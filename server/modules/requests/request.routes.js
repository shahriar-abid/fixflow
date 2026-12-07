const router = require('express').Router();
const { body, param, query } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const upload = require('../../middleware/upload');
const validate = require('../../middleware/validate');
const { CATEGORIES, PRIORITIES } = require('../../shared/constants');
const ctrl = require('./request.controller');

// upload.array() runs before the rules: multer fills req.body for multipart

const idRule = [param('id').isMongoId().withMessage('Invalid request id')];

const createRules = [
  body('property').isMongoId().withMessage('Select a property'),
  body('unit').isMongoId().withMessage('Select a unit'),
  body('category').isIn(CATEGORIES).withMessage('Select a category'),
  body('urgency').isIn(PRIORITIES).withMessage('Select an urgency'),
  body('title').trim().notEmpty().withMessage('Title is required')
    .isLength({ max: 120 }).withMessage('Title can be at most 120 characters'),
  body('description').trim().notEmpty().withMessage('Description is required')
    .isLength({ max: 1000 }).withMessage('Description can be at most 1000 characters'),
];

// same fields as create, all optional
const updateRules = [
  ...idRule,
  body('category').optional().isIn(CATEGORIES).withMessage('Select a category'),
  body('urgency').optional().isIn(PRIORITIES).withMessage('Select an urgency'),
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty')
    .isLength({ max: 120 }).withMessage('Title can be at most 120 characters'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty')
    .isLength({ max: 1000 }).withMessage('Description can be at most 1000 characters'),
  // one publicId arrives as a string, several as an array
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

router.use(protect);

router.post('/', allow('resident'), upload.array('photos', 5), createRules, validate, ctrl.create);

// before "/:id", or Express reads "mine" as an id
router.get('/mine', allow('resident'), listRules, validate, ctrl.listMine);

router.get('/:id', allow('resident', 'manager', 'admin'), idRule, validate, ctrl.getOne);
router.patch('/:id', allow('resident'), upload.array('photos', 5), updateRules, validate, ctrl.update);
router.patch('/:id/cancel', allow('resident'), cancelRules, validate, ctrl.cancel);

module.exports = router;
