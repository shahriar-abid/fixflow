const authService = require('./auth.service');

async function login(req, res) {
  const data = await authService.login(req.body);
  res.json({ success: true, data, message: 'Logged in' });
}

async function getMe(req, res) {
  const user = await authService.getMe(req.user._id);
  res.json({ success: true, data: user });
}

async function updateMe(req, res) {
  const user = await authService.updateMe(req.user._id, req.body);
  res.json({ success: true, data: user, message: 'Profile updated' });
}

module.exports = { login, getMe, updateMe };
