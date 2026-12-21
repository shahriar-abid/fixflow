const { validationResult } = require('express-validator');
const AppError = require('../shared/AppError');

// runs after the rules: 400 with [{ field, message }] if any failed
module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new AppError(400, 'Validation failed', errors));
};
