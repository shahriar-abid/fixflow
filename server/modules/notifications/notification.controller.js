const notificationService = require('./notification.service');

// GET /api/notifications
async function listMine(req, res) {
  const notifications = await notificationService.listMine(req.user._id);
  res.json({ success: true, data: notifications });
}

// PATCH /api/notifications/:id/read
async function markRead(req, res) {
  const notification = await notificationService.markRead(req.user._id, req.params.id);
  res.json({ success: true, data: notification });
}

module.exports = { listMine, markRead };
