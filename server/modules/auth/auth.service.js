const jwt = require('jsonwebtoken');
const AppError = require('../../shared/AppError');
const User = require('./user.model');
const Unit = require('../properties/unit.model');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// The user object the client receives: no password, unit and property filled in
function findUserForClient(id) {
  return User.findById(id).populate({ path: 'unit', populate: { path: 'property' } });
}

// Only residents sign up. Managers and technicians are created by the admin.
async function signup({ name, email, password, phone, unit }) {
  if (await User.exists({ email })) throw new AppError(409, 'This email is already registered');
  if (!(await Unit.exists({ _id: unit }))) throw new AppError(400, 'Selected unit does not exist');

  const user = await User.create({ name, email, password, phone, unit, role: 'resident' });
  return { token: signToken(user), user: await findUserForClient(user._id) };
}

async function login({ email, password }) {
  // password has select:false in the schema, so ask for it explicitly
  const user = await User.findOne({ email }).select('+password');

  // Same message for both cases so nobody can test which emails exist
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

module.exports = { signup, login, getMe, updateMe };
