// Member-4: URL for the manager's analytics, under /api/analytics
const router = require('express').Router();
const { query } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const ctrl = require('./analytics.controller');

// optional dates like 2026-12-01
const dateRule = (field) => query(field).optional({ values: 'falsy' })
  .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Choose a valid date').bail()
  .custom((value) => !Number.isNaN(Date.parse(value))).withMessage('Choose a valid date');

router.get('/', protect, allow('manager'), [dateRule('from'), dateRule('to')], validate, ctrl.getDashboard);

module.exports = router;
