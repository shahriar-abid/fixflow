// req.board is set in the routes: the building and what the user is there
const noticeService = require('./notice.service');
const complaintService = require('./complaint.service');
const meetingService = require('./meeting.service');

async function getBoard(req, res) {
  const { buildings, building, isManager, isCommittee } = req.board;
  res.json({ success: true, data: { buildings, building: building._id, isManager, isCommittee } });
}

async function listNotices(req, res) {
  res.json({ success: true, data: await noticeService.listNotices(req.board) });
}

async function createNotice(req, res) {
  const notice = await noticeService.createNotice(req.user, req.board, req.body);
  res.status(201).json({ success: true, data: notice, message: 'Notice posted' });
}

async function deleteNotice(req, res) {
  await noticeService.deleteNotice(req.board, req.params.id);
  res.json({ success: true, message: 'Notice removed' });
}

async function listComplaints(req, res) {
  res.json({ success: true, data: await complaintService.listComplaints(req.user, req.board) });
}

async function getComplaint(req, res) {
  res.json({ success: true, data: await complaintService.getComplaint(req.user, req.board, req.params.id) });
}

async function createComplaint(req, res) {
  const complaint = await complaintService.createComplaint(req.user, req.board, req.body);
  res.status(201).json({ success: true, data: complaint, message: 'Complaint sent to the manager' });
}

async function replyToComplaint(req, res) {
  const complaint = await complaintService.reply(req.user, req.board, req.params.id, req.body.text);
  res.status(201).json({ success: true, data: complaint, message: 'Reply sent' });
}

async function resolveComplaint(req, res) {
  const complaint = await complaintService.resolve(req.user, req.board, req.params.id);
  res.json({ success: true, data: complaint, message: 'Complaint resolved' });
}

async function makeTopic(req, res) {
  await complaintService.makeTopic(req.user, req.board, req.params.id);
  res.status(201).json({ success: true, message: 'Added to the possible topics' });
}

async function getMeetings(req, res) {
  res.json({ success: true, data: await meetingService.getMeetings(req.board) });
}

async function suggestTopic(req, res) {
  const topic = await meetingService.suggestTopic(req.user, req.board, req.body);
  res.status(201).json({ success: true, data: topic, message: 'Topic suggested' });
}

async function saveMeeting(req, res) {
  const meeting = await meetingService.saveMeeting(req.user, req.board, req.body);
  res.json({ success: true, data: meeting, message: 'Meeting saved and everyone notified' });
}

async function decide(req, res) {
  const topic = await meetingService.decide(req.user, req.board, req.params.id, req.body);
  res.json({ success: true, data: topic, message: 'Decision saved' });
}

async function closeMeeting(req, res) {
  const meeting = await meetingService.closeMeeting(req.user, req.board, req.params.id, req.body.notes);
  res.json({ success: true, data: meeting, message: 'Meeting closed' });
}

async function getCommittee(req, res) {
  res.json({ success: true, data: await meetingService.getCommittee(req.board) });
}

module.exports = {
  getBoard, listNotices, createNotice, deleteNotice,
  listComplaints, getComplaint, createComplaint, replyToComplaint, resolveComplaint, makeTopic,
  getMeetings, suggestTopic, saveMeeting, decide, closeMeeting, getCommittee,
};
