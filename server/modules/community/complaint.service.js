const AppError = require('../../shared/AppError');
const { COMPLAINT_STATUSES } = require('../../shared/constants');
const { notify } = require('../notifications/notification.service');
const { managerOnly } = require('./community.access');
const Complaint = require('./complaint.model');
const Topic = require('./topic.model');

const [OPEN, REPLIED, IN_MEETING, RESOLVED] = COMPLAINT_STATUSES;

// the manager and the committee see all of the building's, others only their own
function listComplaints(user, board) {
  const filter = { building: board.building._id };
  if (!board.isManager && !board.isCommittee) filter.by = user._id;
  return Complaint.find(filter).sort({ createdAt: -1 }).select('-thread').populate('by', 'name');
}

async function findComplaint(user, board, id) {
  const complaint = await Complaint.findOne({ _id: id, building: board.building._id });
  if (!complaint) throw new AppError(404, 'Complaint not found');
  if (!board.isManager && !board.isCommittee && !complaint.by.equals(user._id)) {
    throw new AppError(403, 'You cannot see this complaint');
  }
  return complaint;
}

async function getComplaint(user, board, id) {
  const complaint = await findComplaint(user, board, id);
  return complaint.populate([{ path: 'by', select: 'name' }, { path: 'thread.by', select: 'name role' }]);
}

async function createComplaint(user, board, { title, body }) {
  if (board.isManager) throw new AppError(403, 'Complaints are written by residents and owners');
  const complaint = await Complaint.create({ building: board.building._id, by: user._id, title, body });
  if (board.building.manager) await notify(board.building.manager, `${user.name} sent a complaint: ${title}`);
  return complaint;
}

// the author and the manager may act; the committee only reads
async function findForAction(user, board, id) {
  const complaint = await findComplaint(user, board, id);
  if (!board.isManager && !complaint.by.equals(user._id)) {
    throw new AppError(403, 'Only the author and the manager can do this');
  }
  if (complaint.status === RESOLVED) throw new AppError(409, 'This complaint is already resolved');
  return complaint;
}

// tells the other side
async function notifyOther(user, board, complaint, text) {
  const to = board.isManager ? complaint.by : board.building.manager;
  if (to && !to.equals(user._id)) await notify(to, text);
}

async function reply(user, board, id, text) {
  const complaint = await findForAction(user, board, id);
  complaint.thread.push({ by: user._id, text });
  if (board.isManager && complaint.status === OPEN) complaint.status = REPLIED;
  await complaint.save();
  await notifyOther(user, board, complaint, `${user.name} replied to the complaint "${complaint.title}".`);
  return getComplaint(user, board, id);
}

async function resolve(user, board, id) {
  const complaint = await findForAction(user, board, id);
  complaint.status = RESOLVED;
  await complaint.save();
  await notifyOther(user, board, complaint, `The complaint "${complaint.title}" was marked resolved by ${user.name}.`);
  return getComplaint(user, board, id);
}

// Everyone can see topics but not complaints, so only the title is copied:
// not the text and not who wrote it.
async function makeTopic(manager, board, id) {
  managerOnly(board);
  // changes it only once, so two clicks cannot make two topics
  const complaint = await Complaint.findOneAndUpdate(
    { _id: id, building: board.building._id, status: { $in: [OPEN, REPLIED] } },
    { status: IN_MEETING },
    { returnDocument: 'after' }
  );
  if (!complaint) throw new AppError(409, 'This complaint is already a topic, or resolved');

  const topic = await Topic.create({
    building: complaint.building, title: complaint.title, suggestedBy: manager._id, complaint: complaint._id,
  });
  await notify(complaint.by, `Your complaint "${complaint.title}" will be discussed at a meeting.`);
  return topic;
}

module.exports = { listComplaints, getComplaint, createComplaint, reply, resolve, makeTopic };
