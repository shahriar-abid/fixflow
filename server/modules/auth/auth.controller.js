const authService = require('./auth.service');

// Controllers only read the request and send the response.
// The rules live in auth.service.js.

async function signup(req, res) {
  const data = await authService.signup(req.body);
  res.status(201).json({ success: true, data, message: 'Account created' });
}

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

module.exports = { signup, login, getMe, updateMe };
