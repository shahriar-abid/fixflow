const router = require('express').Router();
const { body, param } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const { ASSET_TYPES, ASSET_STATUSES } = require('../../shared/constants');
const ctrl = require('./asset.controller');

const idRule = [param('id').isMongoId().withMessage('Invalid asset id')];

// falsy: an empty string from the form counts as "not sent"
const optionalRules = [
  body('flat').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid flat'),
  body('location').optional().trim().isLength({ max: 120 }).withMessage('Location can be at most 120 characters'),
  body('model').optional().trim().isLength({ max: 80 }).withMessage('Model can be at most 80 characters'),
  body('installDate').optional({ values: 'falsy' }).isISO8601().withMessage('Enter a valid install date'),
  body('warrantyEnd').optional({ values: 'falsy' }).isISO8601().withMessage('Enter a valid warranty end date'),
  body('supplier').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid supplier'),
  body('serviceIntervalDays').optional({ values: 'falsy' }).isInt({ min: 1, max: 3650 }).withMessage('Service interval must be 1 day or more'),
  body('lastServiceDate').optional({ values: 'falsy' }).isISO8601().withMessage('Enter a valid last service date'),
];

const createRules = [
  body('name').trim().notEmpty().withMessage('Name is required')
    .isLength({ max: 80 }).withMessage('Name can be at most 80 characters'),
  body('type').isIn(ASSET_TYPES).withMessage('Select a type'),
  ...optionalRules,
];

const updateRules = [
  ...idRule,
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty')
    .isLength({ max: 80 }).withMessage('Name can be at most 80 characters'),
  body('type').optional().isIn(ASSET_TYPES).withMessage('Select a type'),
  body('status').optional().isIn(ASSET_STATUSES).withMessage('Select a status'),
  ...optionalRules,
];

router.get('/:id/history', protect, allow('manager', 'technician'), idRule, validate, ctrl.history);

// only managers, and the service keeps each one inside their own building
router.use(protect, allow('manager'));

router.post('/maintenance-check', ctrl.maintenanceCheck);
router.get('/', ctrl.list);
// before "/:id", or Express reads "suppliers" as an id
router.get('/suppliers', ctrl.listSuppliers);
router.get('/:id', idRule, validate, ctrl.getOne);
router.post('/', createRules, validate, ctrl.create);
router.patch('/:id', updateRules, validate, ctrl.update);
router.patch('/:id/retire', idRule, validate, ctrl.retire);
router.delete('/:id', idRule, validate, ctrl.remove);

module.exports = router;
