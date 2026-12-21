const AppError = require('../../shared/AppError');
const Flat = require('../buildings/flat.model');
const FundEntry = require('../costs/fundEntry.model');
const { getMoney } = require('../costs/fund.service');
const { notify, notifyMany } = require('../notifications/notification.service');
const { managerOnly, findMembers } = require('./community.access');
const Complaint = require('./complaint.model');
const Meeting = require('./meeting.model');
const Topic = require('./topic.model');

// "2026-12-17" in Dhaka
function dhakaDay(date) {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
}

function formatMeeting(meeting) {
  const at = meeting.at.toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka',
  });
  return `${at}, ${meeting.place}`;
}

// { next, past, topics }: topics are the possible ones, waiting for a meeting
async function getMeetings(board) {
  const building = board.building._id;
  const [meetings, allTopics] = await Promise.all([
    Meeting.find({ building }).sort({ at: -1 }).lean(),
    Topic.find({ building }).sort({ createdAt: 1 }).populate('suggestedBy', 'name').populate('decidedBy', 'name').lean(),
  ]);
  for (const meeting of meetings) {
    meeting.topics = allTopics.filter((topic) => topic.meeting && topic.meeting.equals(meeting._id));
  }
  const next = meetings.find((meeting) => meeting.status === 'Planned') || null;
  return {
    next,
    // decisions are written from the day of the meeting on
    started: Boolean(next) && dhakaDay(next.at) <= dhakaDay(new Date()),
    past: meetings.filter((meeting) => meeting.status === 'Held'),
    topics: allTopics.filter((topic) => !topic.meeting),
  };
}

function suggestTopic(user, board, { title, details }) {
  return Topic.create({ building: board.building._id, title, details, suggestedBy: user._id });
}

// plans the next meeting, or changes it if there already is one
async function saveMeeting(manager, board, { at, place, topics }) {
  managerOnly(board);
  const building = board.building._id;

  const meeting = await Meeting.db.transaction(async (session) => {
    const saved = await Meeting.findOneAndUpdate(
      { building, status: 'Planned' }, { at, place }, { upsert: true, session, returnDocument: 'after' }
    );
    // the new agenda replaces the old one; a topic that already has a decision stays
    const open = { building, decision: null };
    await Topic.updateMany({ ...open, meeting: saved._id }, { meeting: null }, { session });
    await Topic.updateMany({ ...open, meeting: null, _id: { $in: topics } }, { meeting: saved._id }, { session });
    return saved;
  });

  const members = await findMembers(building);
  await notifyMany(members.map((member) => member._id), `Next building meeting: ${formatMeeting(meeting)}.`);
  return meeting;
}

function checkStarted(meeting) {
  if (dhakaDay(meeting.at) > dhakaDay(new Date())) throw new AppError(409, 'This meeting has not started yet');
}

// a committee member writes down what was decided; they can correct it until the meeting is closed
async function decide(user, board, topicId, { decision, actions }) {
  if (!board.isCommittee) throw new AppError(403, 'Only committee members record decisions');
  const topic = await Topic.findOne({ _id: topicId, building: board.building._id }).select('+complaint').populate('meeting');
  if (!topic) throw new AppError(404, 'Topic not found');
  if (!topic.meeting || topic.meeting.status !== 'Planned') throw new AppError(409, 'This topic is not in the current meeting');
  checkStarted(topic.meeting);

  topic.decision = decision;
  topic.actions = actions;
  topic.decidedBy = user._id;
  await topic.save();

  if (topic.complaint) {
    const complaint = await Complaint.findOneAndUpdate({ _id: topic.complaint, status: { $ne: 'Resolved' } }, { status: 'Resolved' });
    if (complaint) await notify(complaint.by, `The meeting decided about "${complaint.title}": ${decision}`);
  }
  return topic;
}

// topics without a decision go back to the possible ones
async function closeMeeting(manager, board, id, notes) {
  managerOnly(board);
  const meeting = await Meeting.findOne({ _id: id, building: board.building._id, status: 'Planned' });
  if (!meeting) throw new AppError(404, 'Meeting not found');
  checkStarted(meeting);

  return Meeting.db.transaction(async (session) => {
    await Topic.updateMany({ meeting: meeting._id, decision: null }, { meeting: null }, { session });
    return Meeting.findByIdAndUpdate(meeting._id, { status: 'Held', notes }, { session, returnDocument: 'after' });
  });
}

// the names everyone sees, and the fund for the committee and the manager.
// Rent and withdrawals are the owners' private money, so they are not listed.
async function getCommittee(board) {
  const building = board.building._id;
  const people = await findMembers(building);
  const owners = await Flat.distinct('owner', { building });
  const members = people.filter((person) => person.committee && owners.some((id) => id.equals(person._id)));

  let fund = null;
  if (board.isManager || board.isCommittee) {
    const [money, entries] = await Promise.all([
      getMoney(building),
      FundEntry.find({ building, kind: { $nin: ['rent', 'withdrawal'] } }).sort({ at: -1 }).limit(50).select('text details amount at'),
    ]);
    fund = { ...money, entries };
  }
  return { members, fund };
}

module.exports = { getMeetings, suggestTopic, saveMeeting, decide, closeMeeting, getCommittee };
