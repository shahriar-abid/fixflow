// Member-4: sends the manager's analytics
const AppError = require('../../shared/AppError');
const analyticsService = require('./analytics.service');

// "2026-12-01" is a day in Dhaka: from its first to its last moment
function startOfDay(text) {
  return new Date(`${text}T00:00:00.000+06:00`);
}
function endOfDay(text) {
  return new Date(`${text}T23:59:59.999+06:00`);
}

// GET /api/analytics?from=2026-10-01&to=2026-12-15  (both optional)
async function getDashboard(req, res) {
  const range = {};
  if (req.query.from) range.from = startOfDay(req.query.from);
  if (req.query.to) range.to = endOfDay(req.query.to);
  if (range.from && range.to && range.from > range.to) {
    throw new AppError(400, 'The "from" date must be before the "to" date');
  }

  const data = await analyticsService.getDashboard(req.user, range);
  res.json({ success: true, data });
}

module.exports = { getDashboard };
