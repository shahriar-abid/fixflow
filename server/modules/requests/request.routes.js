const router = require('express').Router();
const { body, param, query } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const upload = require('../../middleware/upload');
const validate = require('../../middleware/validate');
const { CATEGORIES, URGENCY } = require('../../shared/constants');
const ctrl = require('./request.controller');

// ---------- validation rules ----------
// With photos the body is multipart/form-data, so upload.array() must run
// BEFORE these rules: multer is what fills req.body for multipart forms.

const idRule = [param('id').isMongoId().withMessage('Invalid request id')];

const createRules = [
  body('property').isMongoId().withMessage('Select a property'),
  body('unit').isMongoId().withMessage('Select a unit'),
  body('category').isIn(CATEGORIES).withMessage('Select a category'),
  body('urgency').isIn(URGENCY).withMessage('Select an urgency'),
  body('title').trim().notEmpty().withMessage('Title is required')
    .isLength({ max: 120 }).withMessage('Title can be at most 120 characters'),
  body('description').trim().notEmpty().withMessage('Description is required')
    .isLength({ max: 1000 }).withMessage('Description can be at most 1000 characters'),
];

// Same fields as create, but every one is optional (send only what changed).
// Property and unit cannot be changed: a resident only has one unit.
const updateRules = [
  ...idRule,
  body('category').optional().isIn(CATEGORIES).withMessage('Select a category'),
  body('urgency').optional().isIn(URGENCY).withMessage('Select an urgency'),
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty')
    .isLength({ max: 120 }).withMessage('Title can be at most 120 characters'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty')
    .isLength({ max: 1000 }).withMessage('Description can be at most 1000 characters'),
  // publicIds of photos to delete. One value arrives as a string, several as
  // an array, so toArray() makes it always an array.
  body('removePhotos').optional().toArray(),
  body('removePhotos.*').isString().withMessage('Invalid photo id'),
];

const cancelRules = [
  ...idRule,
  body('reason').trim().notEmpty().withMessage('Please give a reason for cancelling')
    .isLength({ max: 500 }).withMessage('Reason can be at most 500 characters'),
];

const listRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be 1 or more'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
];

// ---------- routes ----------
// Every route needs a logged-in user
router.use(protect);

router.post('/', allow('resident'), upload.array('photos', 5), createRules, validate, ctrl.create);

// "/mine" must come before "/:id", otherwise Express reads "mine" as an id
router.get('/mine', allow('resident'), listRules, validate, ctrl.listMine);

router.get('/:id', allow('resident', 'manager', 'admin'), idRule, validate, ctrl.getOne);
router.patch('/:id', allow('resident'), upload.array('photos', 5), updateRules, validate, ctrl.update);
router.patch('/:id/cancel', allow('resident'), cancelRules, validate, ctrl.cancel);

module.exports = router;
