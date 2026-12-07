const { REQUEST_STATUS } = require('../../shared/constants');
const dispatchService = require('./dispatch.service');

// GET /api/dispatch/requests?status=Submitted
async function listForManager(req, res) {
  const status = req.query.status || REQUEST_STATUS.SUBMITTED;
  const requests = await dispatchService.listForManager(req.user, status);
  res.json({ success: true, data: requests });
}

module.exports = { listForManager };
