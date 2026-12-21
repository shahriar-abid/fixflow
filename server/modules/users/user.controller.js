const userService = require('./user.service');

// POST /api/users
async function create(req, res) {
  const user = await userService.createAccount(req.user, req.body);
  res.status(201).json({ success: true, data: user, message: 'Account created' });
}

// GET /api/users
async function list(req, res) {
  const people = await userService.listPeople(req.user);
  res.json({ success: true, data: people });
}

// PATCH /api/users/:id/active
async function setActive(req, res) {
  const user = await userService.setActive(req.user, req.params.id, req.body.isActive);
  res.json({ success: true, data: { _id: user._id, isActive: user.isActive }, message: user.isActive ? 'Account activated' : 'Account deactivated' });
}

// PATCH /api/users/:id/committee
async function setCommittee(req, res) {
  const user = await userService.setCommittee(req.params.id, req.body.title);
  res.json({ success: true, data: { _id: user._id, committee: user.committee }, message: user.committee ? 'Added to the committee' : 'Removed from the committee' });
}

module.exports = { setCommittee, create, list, setActive };
