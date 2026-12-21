const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { startDb, stopDb, clearDb } = require('./db');
const { addUser, createBuilding } = require('./people');
const Building = require('../modules/buildings/building.model');
const Flat = require('../modules/buildings/flat.model');
const Notification = require('../modules/notifications/notification.model');
const Request = require('../modules/requests/request.model');
const Complaint = require('../modules/community/complaint.model');
const Topic = require('../modules/community/topic.model');
const Meeting = require('../modules/community/meeting.model');
const { findBoard } = require('../modules/community/community.access');
const notices = require('../modules/community/notice.service');
const complaints = require('../modules/community/complaint.service');
const meetings = require('../modules/community/meeting.service');
const { setCommittee } = require('../modules/users/user.service');

before(startDb);
after(stopDb);
beforeEach(clearDb);

const HOUR = 60 * 60 * 1000;

// 5B: Rahim rents from Nusrat, who is on the committee. 3A: Sabbir lives in his own flat.
async function createCommunity() {
  const home = await createBuilding();
  const nusrat = await addUser('nusrat', 'owner', { committee: 'President' });
  const rahim = await addUser('rahim', 'resident');
  const sabbir = await addUser('sabbir', 'resident');
  await Flat.updateOne({ _id: home.flat._id }, { owner: nusrat._id, occupant: rahim._id });
  await Flat.create({ building: home.building._id, no: '3A', owner: sabbir._id, occupant: sabbir._id });

  const board = {};
  for (const user of [home.manager, nusrat, rahim, sabbir]) board[user.name] = await findBoard(user);
  return { ...home, nusrat, rahim, sabbir, board };
}

test('the board knows who manages, who is on the committee, and refuses outsiders', async () => {
  const { board, building } = await createCommunity();
  assert.equal(board.manager.isManager, true);
  assert.equal(board.nusrat.isCommittee, true);
  assert.equal(board.rahim.isCommittee, false);

  const stranger = await addUser('stranger', 'resident');
  await assert.rejects(findBoard(stranger), { statusCode: 403 });
  const tower = await Building.create({ name: 'Lake Tower', address: 'Gulshan' });
  await assert.rejects(findBoard(await addUser('late', 'owner'), building._id.toString()), { statusCode: 403 });
  assert.ok(tower);
});

test('only an owner of a flat can be on the committee', async () => {
  const { sabbir, rahim } = await createCommunity();
  await setCommittee(sabbir._id, 'Secretary');
  await assert.rejects(setCommittee(rahim._id, 'Treasurer'), { statusCode: 400 });
  const cleared = await setCommittee(sabbir._id, '');
  assert.equal(cleared.committee, undefined);
});

test('a notice reaches the residents and hides after its end date', async () => {
  const { manager, rahim, nusrat, building, board } = await createCommunity();
  await notices.createNotice(manager, board.manager, { title: 'Water off Friday', body: '10am to 2pm', until: new Date(Date.now() + HOUR) });
  assert.equal(await Notification.countDocuments({ to: rahim._id }), 1);
  assert.equal(await Notification.countDocuments({ to: nusrat._id }), 0);
  assert.equal((await notices.listNotices(board.rahim)).notices.length, 1);

  await notices.Notice.updateOne({ building: building._id }, { until: new Date(Date.now() - HOUR) });
  assert.equal((await notices.listNotices(board.rahim)).notices.length, 0);
  await assert.rejects(notices.createNotice(rahim, board.rahim, { title: 'Hi', body: 'x' }), { statusCode: 403 });
});

test('approved common-area issues are on the board until they are completed', async () => {
  const { rahim, building, board } = await createCommunity();
  const request = await Request.create({
    code: 'FX-1', reportedBy: rahim._id, building: building._id, scope: 'common', area: 'Lift', category: 'Lift',
    priority: 'High', title: 'Lift stuck', description: 'Stuck', billTo: 'fund',
  });
  const count = async () => (await notices.listNotices(board.rahim)).issues.length;
  assert.equal(await count(), 0);
  await Request.updateOne({ _id: request._id }, { status: 'In Progress' });
  assert.equal(await count(), 1);
  await Request.updateOne({ _id: request._id }, { status: 'Completed' });
  assert.equal(await count(), 0);
});

test('a complaint is seen by its author, the manager and the committee only', async () => {
  const { rahim, sabbir, nusrat, manager, board } = await createCommunity();
  const complaint = await complaints.createComplaint(rahim, board.rahim, { title: 'Loud music', body: 'Every night' });

  assert.equal((await complaints.listComplaints(rahim, board.rahim)).length, 1);
  assert.equal((await complaints.listComplaints(manager, board.manager)).length, 1);
  assert.equal((await complaints.listComplaints(nusrat, board.nusrat)).length, 1);
  assert.equal((await complaints.listComplaints(sabbir, board.sabbir)).length, 0);
  await assert.rejects(complaints.getComplaint(sabbir, board.sabbir, complaint._id), { statusCode: 403 });
});

test("the manager's first reply changes the status; the committee only reads", async () => {
  const { rahim, nusrat, manager, board } = await createCommunity();
  const { _id } = await complaints.createComplaint(rahim, board.rahim, { title: 'Loud music', body: 'Every night' });

  await complaints.reply(rahim, board.rahim, _id, 'Again tonight');
  assert.equal((await Complaint.findById(_id)).status, 'Open');
  const answered = await complaints.reply(manager, board.manager, _id, 'I will talk to them');
  assert.equal(answered.status, 'Manager replied');
  assert.equal(answered.thread.length, 2);
  await assert.rejects(complaints.reply(nusrat, board.nusrat, _id, 'Hello'), { statusCode: 403 });

  await complaints.resolve(manager, board.manager, _id);
  await assert.rejects(complaints.reply(rahim, board.rahim, _id, 'More'), { statusCode: 409 });
});

test('a complaint becomes a topic once, without its text or author', async () => {
  const { rahim, manager, board } = await createCommunity();
  const { _id } = await complaints.createComplaint(rahim, board.rahim, { title: 'Loud music', body: 'Rahim says so' });
  await complaints.makeTopic(manager, board.manager, _id);

  assert.equal((await Complaint.findById(_id)).status, 'Added to next meeting');
  const [topic] = await Topic.find();
  assert.equal(topic.title, 'Loud music');
  assert.equal(topic.details, undefined);
  assert.ok(topic.suggestedBy.equals(manager._id));
  await assert.rejects(complaints.makeTopic(manager, board.manager, _id), { statusCode: 409 });
});

test('a meeting from agenda to past meeting', async () => {
  const { rahim, nusrat, manager, sabbir, board } = await createCommunity();
  const parking = await meetings.suggestTopic(rahim, board.rahim, { title: 'Parking rules' });
  const paint = await meetings.suggestTopic(sabbir, board.sabbir, { title: 'Paint the stairs' });
  const plan = { at: new Date(Date.now() + 1000), place: 'Lobby', topics: [parking.id, paint.id] };

  await assert.rejects(meetings.saveMeeting(rahim, board.rahim, plan), { statusCode: 403 });
  const meeting = await meetings.saveMeeting(manager, board.manager, plan);
  for (const user of [rahim, nusrat, sabbir]) assert.equal(await Notification.countDocuments({ to: user._id }), 1);

  const decision = { decision: 'One car per flat', actions: [{ what: 'Paint numbers', who: 'Farhana', by: new Date(Date.now() + HOUR) }] };
  await assert.rejects(meetings.decide(manager, board.manager, parking._id, decision), { statusCode: 403 });
  await meetings.decide(nusrat, board.nusrat, parking._id, decision);
  await meetings.closeMeeting(manager, board.manager, meeting._id, 'Twelve people came');

  const data = await meetings.getMeetings(board.rahim);
  assert.equal(data.next, null);
  assert.equal(data.past[0].notes, 'Twelve people came');
  assert.equal(data.past[0].topics[0].decision, 'One car per flat');
  // the topic without a decision waits for the next meeting
  assert.deepEqual(data.topics.map((topic) => topic.title), ['Paint the stairs']);
});

test('nothing is decided or closed before the day of the meeting', async () => {
  const { rahim, nusrat, manager, board } = await createCommunity();
  const topic = await meetings.suggestTopic(rahim, board.rahim, { title: 'Parking rules' });
  const meeting = await meetings.saveMeeting(manager, board.manager, { at: new Date(Date.now() + 72 * HOUR), place: 'Lobby', topics: [topic.id] });
  await assert.rejects(meetings.decide(nusrat, board.nusrat, topic._id, { decision: 'Yes', actions: [] }), { statusCode: 409 });
  await assert.rejects(meetings.closeMeeting(manager, board.manager, meeting._id, 'Done'), { statusCode: 409 });
});

test('changing the next meeting replaces its agenda, there is never a second one', async () => {
  const { rahim, manager, board } = await createCommunity();
  const one = await meetings.suggestTopic(rahim, board.rahim, { title: 'One' });
  const two = await meetings.suggestTopic(rahim, board.rahim, { title: 'Two' });
  const at = new Date(Date.now() + HOUR);
  await meetings.saveMeeting(manager, board.manager, { at, place: 'Lobby', topics: [one.id] });
  await meetings.saveMeeting(manager, board.manager, { at, place: 'Roof', topics: [two.id] });

  assert.equal(await Meeting.countDocuments(), 1);
  const { next, topics } = await meetings.getMeetings(board.rahim);
  assert.equal(next.place, 'Roof');
  assert.deepEqual(next.topics.map((topic) => topic.title), ['Two']);
  assert.deepEqual(topics.map((topic) => topic.title), ['One']);
});

test('a decided topic resolves the complaint it came from', async () => {
  const { rahim, nusrat, manager, board } = await createCommunity();
  const { _id } = await complaints.createComplaint(rahim, board.rahim, { title: 'Loud music', body: 'Every night' });
  const topic = await complaints.makeTopic(manager, board.manager, _id);
  await meetings.saveMeeting(manager, board.manager, { at: new Date(Date.now() + 1000), place: 'Lobby', topics: [topic.id] });
  await meetings.decide(nusrat, board.nusrat, topic._id, { decision: 'Quiet after 11pm', actions: [] });
  assert.equal((await Complaint.findById(_id)).status, 'Resolved');
});

test('the committee and the manager see the building fund, others do not', async () => {
  const { board } = await createCommunity();
  const { members, fund } = await meetings.getCommittee(board.nusrat);
  assert.deepEqual(members.map((member) => member.name), ['nusrat']);
  assert.equal(fund.balance, 0);
  assert.equal((await meetings.getCommittee(board.rahim)).fund, null);
});
