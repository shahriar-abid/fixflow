const requestService = require('./request.service');

// POST /api/requests  (multipart, files in "photos")
async function create(req, res) {
  const request = await requestService.createRequest(req.user, req.body, req.files);
  res.status(201).json({ success: true, data: request, message: 'Request submitted' });
}

// GET /api/requests/mine?page=1&limit=10&status=Approved&place=common&from=2026-12-01&to=2026-12-07
async function listMine(req, res) {
  // query values arrive as strings
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const { status, place, from, to } = req.query;

  const { requests, meta } = await requestService.listMyRequests(req.user, { page, limit, status, place, from, to });
  res.json({ success: true, data: requests, meta });
}

// GET /api/requests/:id
async function getOne(req, res) {
  const request = await requestService.getRequestById(req.user, req.params.id);
  res.json({ success: true, data: request });
}

// PATCH /api/requests/:id  (JSON, or multipart when adding photos)
async function update(req, res) {
  const { request, resent } = await requestService.updateRequest(req.user, req.params.id, req.body, req.files);
  const message = resent ? 'Request resent' : 'Request updated';
  res.json({ success: true, data: request, message });
}

// PATCH /api/requests/:id/cancel  body: { reason }
async function cancel(req, res) {
  const request = await requestService.cancelRequest(req.user, req.params.id, req.body.reason);
  res.json({ success: true, data: request, message: 'Request cancelled' });
}

// GET /api/requests/building-issues
async function listBuildingIssues(req, res) {
  const requests = await requestService.listBuildingIssues(req.user);
  res.json({ success: true, data: requests });
}

// POST /api/requests/:id/me-too
async function meToo(req, res) {
  const request = await requestService.addMeToo(req.user, req.params.id);
  res.json({ success: true, data: request, message: 'Added: this affects you too' });
}

// GET /api/requests/my-flat-assets
async function listMyFlatAssets(req, res) {
  const assets = await requestService.listMyFlatAssets(req.user);
  res.json({ success: true, data: assets });
}

// DELETE /api/requests/:id/me-too
async function removeMeToo(req, res) {
  const request = await requestService.removeMeToo(req.user, req.params.id);
  res.json({ success: true, data: request, message: 'Removed your "Me too"' });
}

// PATCH /api/requests/:id/confirm
async function confirm(req, res) {
  const request = await requestService.confirmRepair(req.user, req.params.id);
  res.json({ success: true, data: request, message: 'Thanks, the repair is marked as completed' });
}

// PATCH /api/requests/:id/reopen  body: { reason }
async function reopen(req, res) {
  const request = await requestService.reopenRequest(req.user, req.params.id, req.body.reason);
  res.json({ success: true, data: request, message: 'Request reopened' });
}

// POST /api/requests/:id/rating  body: { stars, comment? }
async function rate(req, res) {
  const request = await requestService.rateRepair(req.user, req.params.id, req.body.stars, req.body.comment);
  res.status(201).json({ success: true, data: request, message: 'Thanks for rating the repair' });
}

// PATCH /api/requests/:id/send-back  body: { note? }
async function sendBack(req, res) {
  const request = await requestService.sendBack(req.user, req.params.id, req.body.note);
  res.json({ success: true, data: request, message: 'Sent back to Approved' });
}

// POST /api/requests/:id/remind
async function remind(req, res) {
  await requestService.remindResident(req.user, req.params.id);
  res.json({ success: true, message: 'Reminder sent to the resident' });
}

// GET /api/requests/to-close
async function listToClose(req, res) {
  const requests = await requestService.listJobsToClose(req.user);
  res.json({ success: true, data: requests });
}

module.exports = {
  create,
  listMine,
  getOne,
  update,
  cancel,
  listBuildingIssues,
  listMyFlatAssets,
  meToo,
  removeMeToo,
  confirm,
  reopen,
  rate,
  sendBack,
  remind,
  listToClose,
};
