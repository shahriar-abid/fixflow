const requestService = require('./request.service');

// Controllers only read the request and send the response.
// The rules (ownership, status checks) live in request.service.js.

// POST /api/requests   (multipart/form-data, photos in "photos")
async function create(req, res) {
  const request = await requestService.createRequest(req.user, req.body, req.files);
  res.status(201).json({ success: true, data: request, message: 'Request submitted' });
}

// GET /api/requests/mine?page=1&limit=10
async function listMine(req, res) {
  // Query values are strings, so turn them into numbers (with defaults)
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;

  const { requests, meta } = await requestService.listMyRequests(req.user, { page, limit });
  res.json({ success: true, data: requests, meta });
}

// GET /api/requests/:id
async function getOne(req, res) {
  const request = await requestService.getRequestById(req.user, req.params.id);
  res.json({ success: true, data: request });
}

// PATCH /api/requests/:id   (JSON, or multipart/form-data when adding photos)
async function update(req, res) {
  const request = await requestService.updateRequest(req.user, req.params.id, req.body, req.files);
  res.json({ success: true, data: request, message: 'Request updated' });
}

// PATCH /api/requests/:id/cancel   body: { reason }
async function cancel(req, res) {
  const request = await requestService.cancelRequest(req.user, req.params.id, req.body.reason);
  res.json({ success: true, data: request, message: 'Request cancelled' });
}

module.exports = { create, listMine, getOne, update, cancel };
