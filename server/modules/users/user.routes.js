const router = require('express').Router();
const { body, param } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const { ROLES, CATEGORIES, MIN_PASSWORD } = require('../../shared/constants');
const ctrl = require('./user.controller');

const createRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').trim().isEmail().withMessage('Enter a valid email').toLowerCase(),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ min: 6, max: 20 }).withMessage('Enter a valid phone number'),
  body('password').isLength({ min: MIN_PASSWORD }).withMessage(`Starting password must be at least ${MIN_PASSWORD} characters`),
  body('role').isIn(ROLES).withMessage('Select a role'),
  // which of these is needed depends on the role, the service checks that
  body('building').optional().isMongoId().withMessage('Invalid building'),
  body('flat').optional().isMongoId().withMessage('Invalid flat'),
  body('services').optional().isArray().withMessage('Services must be a list'),
  body('services.*').isIn(CATEGORIES).withMessage('Unknown service'),
  body('skills').optional().isArray().withMessage('Skills must be a list'),
  body('skills.*').trim().notEmpty().withMessage('A skill cannot be empty'),
];

router.post('/', protect, allow('admin', 'manager', 'vendor'), createRules, validate, ctrl.create);
router.get('/', protect, allow('admin', 'manager'), ctrl.list);
router.patch('/:id/active', protect, allow('admin', 'manager'), [
  param('id').isMongoId().withMessage('Invalid account id'),
  body('isActive').isBoolean({ strict: true }).withMessage('Choose active or not active'),
], validate, ctrl.setActive);
router.patch('/:id/committee', protect, allow('admin'), [
  param('id').isMongoId().withMessage('Invalid account id'),
  body('title').isString().withMessage('Enter a title').trim().isLength({ max: 40 }).withMessage('A title can be at most 40 characters'),
], validate, ctrl.setCommittee);

module.exports = router;
