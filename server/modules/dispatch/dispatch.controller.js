const { REQUEST_STATUS } = require('../../shared/constants');
const dispatchService = require('./dispatch.service');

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

module.exports = { listForManager, approve };
