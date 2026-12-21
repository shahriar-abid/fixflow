// Member-4: reads the request, calls a service, sends the answer
const costService = require('./cost.service');
const fundService = require('./fund.service');

// GET /api/costs/jobs
async function listJobs(req, res) {
  const jobs = await costService.listJobs(req.user);
  res.json({ success: true, data: jobs });
}

// GET /api/costs/jobs/:requestId
async function getJob(req, res) {
  const data = await costService.getJobCost(req.user, req.params.requestId);
  res.json({ success: true, data });
}

// POST /api/costs/jobs/:requestId/extra
async function requestExtra(req, res) {
  const extra = await costService.requestExtra(req.user, req.params.requestId, req.body);
  res.status(201).json({ success: true, data: extra, message: 'Extra cost sent for approval' });
}

// PATCH /api/costs/extra/:id/approve
async function approveExtra(req, res) {
  const extra = await costService.decideExtra(req.user, req.params.id, 'Approved');
  res.json({ success: true, data: extra, message: 'Extra cost approved' });
}

// PATCH /api/costs/extra/:id/reject
async function rejectExtra(req, res) {
  const extra = await costService.decideExtra(req.user, req.params.id, 'Rejected');
  res.json({ success: true, data: extra, message: 'Extra cost rejected' });
}

// POST /api/costs/jobs/:requestId/pay
async function payVendor(req, res) {
  const entry = await fundService.payVendor(req.user, req.params.requestId);
  res.status(201).json({ success: true, data: entry, message: 'Vendor paid from the building fund' });
}

// POST /api/costs/visit-fees/:id/pay (id = the rejected quote)
async function payVisitFee(req, res) {
  const entry = await fundService.payVisitFee(req.user, req.params.id);
  res.status(201).json({ success: true, data: entry, message: 'Visit fee paid from the building fund' });
}

// GET /api/costs/fund
async function getFund(req, res) {
  const data = await fundService.getFund(req.user);
  res.json({ success: true, data });
}

// POST /api/costs/fund/expenses
async function addExpense(req, res) {
  const entry = await fundService.addExpense(req.user, req.body);
  res.status(201).json({ success: true, data: entry, message: 'Spending recorded' });
}

// GET /api/costs/payments
async function listPayments(req, res) {
  const payments = await fundService.listVendorPayments(req.user);
  res.json({ success: true, data: payments });
}

module.exports = {
  listJobs,
  getJob,
  requestExtra,
  approveExtra,
  rejectExtra,
  payVendor,
  payVisitFee,
  getFund,
  addExpense,
  listPayments,
};
