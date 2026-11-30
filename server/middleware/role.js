const AppError = require('../shared/AppError');

// Use after protect.  Example:  router.post('/', protect, allow('manager', 'admin'), ...)
const allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    throw new AppError(403, 'You are not allowed to do this');
  }
  next();
};

module.exports = { allow };
