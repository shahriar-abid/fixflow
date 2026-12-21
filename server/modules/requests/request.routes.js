const router = require('express').Router();
const { body, param, query } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const upload = require('../../middleware/upload');
const validate = require('../../middleware/validate');
const {
  REQUEST_STATUS, CATEGORIES, PRIORITIES, COMMON_AREAS, REQUEST_SCOPES, HANDLERS,
  MAX_PHOTOS, MAX_TITLE, MAX_DESCRIPTION,
} = require('../../shared/constants');
const ctrl = require('./request.controller');

// upload.array() runs before the rules: multer fills req.body for multipart

const idRule = [param('id').isMongoId().withMessage('Invalid request id')];

// falsy: an empty string from the form counts as "not sent"
const placeRules = [
  body('area').optional({ values: 'falsy' }).isIn(COMMON_AREAS).withMessage('Select an area'),
  body('floor').optional({ values: 'falsy' }).isInt({ min: 0, max: 99 }).withMessage('Floor must be a number').toInt(),
  body('handler').optional({ values: 'falsy' }).isIn(HANDLERS).withMessage('Choose who handles the quote'),
  body('asset').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid appliance'),
  body('preferredTech').optional().trim().isLength({ max: 200 }).withMessage('Preferred technician can be at most 200 characters'),
];

const createRules = [
  body('scope').isIn(REQUEST_SCOPES).withMessage('Choose "In my flat" or "Common area"'),
  ...placeRules,
  body('category').isIn(CATEGORIES).withMessage('Select a category'),
  body('priority').isIn(PRIORITIES).withMessage('Select a priority'),
  body('title').trim().notEmpty().withMessage('Title is required')
    .isLength({ max: MAX_TITLE }).withMessage(`Title can be at most ${MAX_TITLE} characters`),
  body('description').trim().notEmpty().withMessage('Description is required')
    .isLength({ max: MAX_DESCRIPTION }).withMessage(`Description can be at most ${MAX_DESCRIPTION} characters`),
];

// same fields as create, all optional; scope cannot change
const updateRules = [
  ...idRule,
  ...placeRules,
  body('category').optional().isIn(CATEGORIES).withMessage('Select a category'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Select a priority'),
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty')
    .isLength({ max: MAX_TITLE }).withMessage(`Title can be at most ${MAX_TITLE} characters`),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty')
    .isLength({ max: MAX_DESCRIPTION }).withMessage(`Description can be at most ${MAX_DESCRIPTION} characters`),
  // one publicId arrives as a string, several as an array
  body('removePhotos').optional().toArray(),
  body('removePhotos.*').isString().withMessage('Invalid photo id'),
];

const cancelRules = [
  ...idRule,
  body('reason').trim().notEmpty().withMessage('Please give a reason for cancelling')
    .isLength({ max: 500 }).withMessage('Reason can be at most 500 characters'),
];

const reopenRules = [
  ...idRule,
  body('reason').trim().notEmpty().withMessage('Please say what is still wrong')
    .isLength({ max: 500 }).withMessage('Reason can be at most 500 characters'),
];

const ratingRules = [
  ...idRule,
  body('stars').isInt({ min: 1, max: 5 }).withMessage('Choose 1 to 5 stars').toInt(),
  body('comment').optional().trim().isLength({ max: 500 }).withMessage('Comment can be at most 500 characters'),
];

const sendBackRules = [
  ...idRule,
  body('note').optional().trim().isLength({ max: 500 }).withMessage('Note can be at most 500 characters'),
];

const listRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be 1 or more'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  // filters; an empty value means "no filter"
  query('status').optional({ values: 'falsy' }).isIn(Object.values(REQUEST_STATUS)).withMessage('Unknown status'),
  query('place').optional({ values: 'falsy' }).isIn(REQUEST_SCOPES).withMessage('Place must be flat or common'),
  query('from').optional({ values: 'falsy' }).isDate().withMessage('From must be a date like 2026-12-01'),
  query('to').optional({ values: 'falsy' }).isDate().withMessage('To must be a date like 2026-12-07'),
];

router.use(protect);

router.post('/', allow('resident'), upload.array('photos', MAX_PHOTOS), createRules, validate, ctrl.create);

// before "/:id", or Express reads these words as an id
router.get('/mine', allow('resident'), listRules, validate, ctrl.listMine);
router.get('/building-issues', allow('resident'), ctrl.listBuildingIssues);
router.get('/my-flat-assets', allow('resident'), ctrl.listMyFlatAssets);
router.get('/to-close', allow('manager'), ctrl.listToClose);

// the service lets in only the people involved in the request
router.get('/:id', allow('resident', 'manager', 'vendor', 'technician', 'admin'), idRule, validate, ctrl.getOne);
router.post('/:id/me-too', allow('resident'), idRule, validate, ctrl.meToo);
router.delete('/:id/me-too', allow('resident'), idRule, validate, ctrl.removeMeToo);
router.patch('/:id', allow('resident'), upload.array('photos', MAX_PHOTOS), updateRules, validate, ctrl.update);
router.patch('/:id/cancel', allow('resident'), cancelRules, validate, ctrl.cancel);
router.patch('/:id/confirm', allow('resident'), idRule, validate, ctrl.confirm);
router.patch('/:id/reopen', allow('resident'), reopenRules, validate, ctrl.reopen);
router.post('/:id/rating', allow('resident'), ratingRules, validate, ctrl.rate);
router.patch('/:id/send-back', allow('manager'), sendBackRules, validate, ctrl.sendBack);
router.post('/:id/remind', allow('manager'), idRule, validate, ctrl.remind);

module.exports = router;
