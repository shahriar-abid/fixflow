const router = require('express').Router();
const { body, param } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const ctrl = require('./building.controller');

const idRule = param('id').isMongoId().withMessage('Invalid building id');
const flatIdRule = param('flatId').isMongoId().withMessage('Invalid flat id');

const buildingRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 80 }).withMessage('Name can be at most 80 characters'),
  body('address').trim().notEmpty().withMessage('Address is required').isLength({ max: 200 }).withMessage('Address can be at most 200 characters'),
  body('area').optional().trim().isLength({ max: 80 }).withMessage('Area can be at most 80 characters'),
  body('serviceCharge').isInt({ min: 0, max: 1000000 }).withMessage('Enter the service charge in whole taka').toInt(),
  body('telegramChannel').optional({ values: 'falsy' }).trim().matches(/^@\w{5,32}$/).withMessage('Enter the channel like @green_view'),
];

const flatRules = [
  body('no').trim().notEmpty().withMessage('Flat number is required').isLength({ max: 10 }).withMessage('Flat number can be at most 10 characters').toUpperCase(),
  body('floor').isInt({ min: 0, max: 100 }).withMessage('Enter a floor from 0 to 100').toInt(),
];

// null (or empty) = nobody lives there / the company owns it
const personRule = body('user').optional({ values: 'falsy' }).isMongoId().withMessage('Select a person');

router.get('/', protect, ctrl.list);
router.get('/my-flats', protect, allow('owner', 'resident'), ctrl.listMine);
router.get('/my-flats/:flatId', protect, allow('owner', 'resident'), flatIdRule, validate, ctrl.getMine);
router.get('/:id/flats', protect, allow('admin', 'manager'), idRule, validate, ctrl.listFlats);

// the admin sets up the buildings
router.post('/', protect, allow('admin'), buildingRules, validate, ctrl.create);
router.patch('/:id', protect, allow('admin'), idRule, buildingRules, validate, ctrl.update);
router.patch('/:id/manager', protect, allow('admin'), idRule, body('manager').isMongoId().withMessage('Select a manager'), validate, ctrl.setManager);

// the manager sets up the flats of their own building
router.post('/:id/flats', protect, allow('admin', 'manager'), idRule, flatRules, validate, ctrl.createFlat);
router.patch('/:id/flats/:flatId', protect, allow('admin', 'manager'), idRule, flatIdRule, flatRules, validate, ctrl.updateFlat);
router.patch('/:id/flats/:flatId/occupant', protect, allow('admin', 'manager'), idRule, flatIdRule, personRule, validate, ctrl.setOccupant);
router.patch('/:id/flats/:flatId/owner', protect, allow('admin', 'manager'), idRule, flatIdRule, personRule, validate, ctrl.setOwner);

module.exports = router;
