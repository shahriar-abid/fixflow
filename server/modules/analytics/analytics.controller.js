// Member-4: sends the manager's analytics
const analyticsService = require('./analytics.service');

// GET /api/analytics
async function getDashboard(req, res) {
  const data = await analyticsService.getDashboard(req.user);
  res.json({ success: true, data });
}

module.exports = { getDashboard };
