const telegramService = require('./telegram.service');

// POST /api/telegram/link
async function createLink(req, res) {
  const link = await telegramService.createLink(req.user);
  res.json({ success: true, data: link });
}

// GET /api/telegram/status
async function getStatus(req, res) {
  const status = await telegramService.getStatus(req.user);
  res.json({ success: true, data: status });
}

// DELETE /api/telegram/link
async function unlink(req, res) {
  await telegramService.unlink(req.user);
  res.json({ success: true, message: 'Telegram disconnected' });
}

module.exports = { createLink, getStatus, unlink };
