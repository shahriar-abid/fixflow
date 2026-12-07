const jwt = require('jsonwebtoken');
const AppError = require('../../shared/AppError');
const User = require('./user.model');
const Flat = require('../buildings/flat.model');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// the user as the client gets it, with the flat they live in (null if none)
async function findUserForClient(id) {
  const user = await User.findById(id).populate('building', 'name').populate('vendor', 'name');
  const flat = await Flat.findOne({ occupant: id }).populate('building', 'name area address');

  const data = user.toObject();
  data.flat = flat;
  return data;
}

async function login({ email, password }) {
  // password is select:false in the schema
  const user = await User.findOne({ email }).select('+password');

  // same message for both, so nobody can test which emails exist
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError(401, 'Wrong email or password');
  }
  if (!user.isActive) throw new AppError(403, 'This account has been deactivated');

  return { token: signToken(user), user: await findUserForClient(user._id) };
}

function getMe(userId) {
  return findUserForClient(userId);
}

async function updateMe(userId, { name, phone }) {
  const user = await User.findById(userId);
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  await user.save();
  return findUserForClient(userId);
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError(400, 'Validation failed', [{ field: 'currentPassword', message: 'Current password is wrong' }]);
  }

  // the model hashes it on save
  user.password = newPassword;
  await user.save();
}

module.exports = { login, getMe, updateMe, changePassword };
