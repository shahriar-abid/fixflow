const userService = require('./user.service');

// POST /api/users
async function create(req, res) {
  const user = await userService.createAccount(req.user, req.body);
  res.status(201).json({ success: true, data: user, message: 'Account created' });
}

module.exports = { create };
