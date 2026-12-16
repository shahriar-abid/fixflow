const { REQUEST_STATUS } = require('../../shared/constants');
const dispatchService = require('./dispatch.service');
const dailyTaskService = require('./dailyTask.service');
const workService = require('./workProgress.service');

// GET /api/dispatch/requests?status=Submitted
async function listForManager(req, res) {
  const status = req.query.status || REQUEST_STATUS.SUBMITTED;
  const requests = await dispatchService.listForManager(req.user, status);
  res.json({ success: true, data: requests });
}

// PATCH /api/dispatch/requests/:id/approve  body: { priority, billTo, asset }
async function approve(req, res) {
  const request = await dispatchService.approveRequest(req.user, req.params.id, req.body);
  res.json({ success: true, data: request, message: 'Request approved' });
}

// PATCH /api/dispatch/requests/:id/reject  body: { reason }
async function reject(req, res) {
  const request = await dispatchService.rejectRequest(req.user, req.params.id, req.body.reason);
  res.json({ success: true, data: request, message: 'Request rejected' });
}

// PATCH /api/dispatch/requests/:id/send  body: { vendor, note }
async function send(req, res) {
  const request = await dispatchService.sendToVendor(req.user, req.params.id, req.body);
  res.json({ success: true, data: request, message: 'Job sent to the vendor' });
}

// GET /api/dispatch/jobs
async function listVendorJobs(req, res) {
  const jobs = await dispatchService.listVendorJobs(req.user);
  res.json({ success: true, data: jobs });
}

// GET /api/dispatch/technicians
async function listVendorTechnicians(req, res) {
  const technicians = await dispatchService.listVendorTechnicians(req.user);
  res.json({ success: true, data: technicians });
}

async function assign(req, res) {
  const request = await dispatchService.scheduleVisit(req.user, req.params.id, 'inspection', req.body, req.body.technician);
  res.json({ success: true, data: request, message: 'Technician assigned' });
}

async function schedule(req, res) {
  const request = await dispatchService.scheduleVisit(req.user, req.params.id, req.params.kind, req.body);
  res.json({ success: true, data: request, message: 'Visit scheduled' });
}

async function requestReschedule(req, res) {
  const reschedule = await dispatchService.requestReschedule(req.user, req.params.id, req.params.kind, req.body);
  res.json({ success: true, data: reschedule, message: 'Request sent to the vendor' });
}

// PATCH /api/dispatch/jobs/:id/decline  body: { reason }
async function decline(req, res) {
  const request = await dispatchService.declineJob(req.user, req.params.id, req.body.reason);
  res.json({ success: true, data: request, message: 'Job declined' });
}

async function dailyTask(req, res) {
  const data = await dailyTaskService.getTasks(req.user);
  res.json({ success: true, data });
}

const cookieOptions = {
  httpOnly: true, sameSite: 'lax', path: '/api/google/callback',
  secure: process.env.GOOGLE_REDIRECT_URI?.startsWith('https:'),
};

function connectCalendar(req, res) {
  const { url, cookie } = dailyTaskService.connect(req.user);
  res.cookie('fixflowCalendar', cookie, { ...cookieOptions, maxAge: 600000 });
  res.json({ success: true, data: { url } });
}

async function googleCallback(req, res) {
  const cookie = req.headers.cookie?.split('; ').find((item) => item.startsWith('fixflowCalendar='));
  res.clearCookie('fixflowCalendar', cookieOptions);
  const page = `${process.env.CLIENT_URL}/technician/daily-task`;
  try {
    const connected = await dailyTaskService.finishConnection(cookie?.split('=')[1], req.query);
    res.redirect(`${page}?calendar=${connected ? 'connected' : 'failed'}`);
  } catch {
    res.redirect(`${page}?calendar=failed`);
  }
}

async function syncCalendar(req, res) {
  await dailyTaskService.syncCalendar(req.user._id, 'sync');
  res.json({ success: true, message: 'Google Calendar updated' });
}

async function disconnectCalendar(req, res) {
  await dailyTaskService.syncCalendar(req.user._id, 'disconnect');
  res.json({ success: true, message: 'Google Calendar disconnected' });
}

async function getWork(req, res) {
  const data = await workService.getWork(req.user, req.params.id);
  res.json({ success: true, data });
}

async function updateWork(req, res) {
  const data = await workService.updateWork(req.user, req.params.id, req.params.action, req.body, req.files);
  res.json({ success: true, data });
}

module.exports = {
  getWork, updateWork,
  listForManager, approve, reject, send, listVendorJobs, listVendorTechnicians, assign, schedule, requestReschedule, decline,
  dailyTask, connectCalendar, googleCallback, syncCalendar, disconnectCalendar,
};
