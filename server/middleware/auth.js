const jwt = require('jsonwebtoken');
const AppError = require('../shared/AppError');
const User = require('../modules/auth/user.model');

// Checks the "Authorization: Bearer <token>" header.
// On success, req.user is the logged-in user (without the password).
async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.split(' ')[1] : null;
  if (!token) throw new AppError(401, 'Please log in first');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new AppError(401, 'Session expired or invalid, please log in again');
  }

  const user = await User.findById(payload.id);
  if (!user || !user.isActive) throw new AppError(401, 'This account no longer exists');

  req.user = user;
  next();
}

module.exports = { protect };
