// Member-4: URLs for the AI suggestion, all under /api/ai
const router = require('express').Router();
const { body, param } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const { CATEGORIES, PRIORITIES } = require('../../shared/constants');
const ctrl = require('./ai.controller');

const idRule = [param('id').isMongoId().withMessage('Invalid request id')];

const applyRules = [
  ...idRule,
  body('category').isIn(CATEGORIES).withMessage('Unknown category'),
  body('priority').isIn(PRIORITIES).withMessage('Unknown priority'),
];

router.use(protect, allow('manager'));

router.post('/requests/:id/suggest', idRule, validate, ctrl.suggest);
router.patch('/requests/:id/apply', applyRules, validate, ctrl.apply);

module.exports = router;
