const router = require('express').Router();
const { body, param } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const upload = require('../../middleware/upload');
const validate = require('../../middleware/validate');
const AppError = require('../../shared/AppError');
const { ASSET_TYPES, MOVE_IN_CONDITIONS } = require('../../shared/constants');
const ctrl = require('./moveIn.controller');

// the form is multipart because of the photos, so the two lists arrive as JSON text
function readLists(req, res, next) {
  try {
    req.body = { items: JSON.parse(req.body.items), newItems: JSON.parse(req.body.newItems) };
  } catch (err) {
    throw new AppError(400, 'Invalid move-in check');
  }
  next();
}

const submitRules = [
  body('items').isArray({ max: 50 }).withMessage('Invalid list of appliances'),
  body('items.*.asset').isMongoId().withMessage('Invalid appliance'),
  body('items.*.condition').isIn(MOVE_IN_CONDITIONS).withMessage('Choose a condition for every appliance'),
  body('newItems').isArray({ max: 10 }).withMessage('Add at most 10 items'),
  body('newItems.*.name').isString().trim().notEmpty().withMessage('Enter a name for every item you add')
    .isLength({ max: 80 }).withMessage('A name can be at most 80 characters'),
  body('newItems.*.type').isIn(ASSET_TYPES).withMessage('Select a type for every item you add'),
];

router.use(protect);

router.get('/mine', allow('resident'), ctrl.getMine);
router.post('/', allow('resident'), upload.any(), readLists, submitRules, validate, ctrl.submit);

router.get('/flat/:flatId', allow('manager', 'owner', 'resident'), param('flatId').isMongoId().withMessage('Invalid flat id'), validate, ctrl.listForFlat);
router.patch('/:id/new-items/:itemId', allow('manager'), [
  param('id').isMongoId().withMessage('Invalid check id'),
  param('itemId').isMongoId().withMessage('Invalid item id'),
  body('decision').isIn(['Approved', 'Rejected']).withMessage('Approve or reject the item'),
], validate, ctrl.answerNewItem);

module.exports = router;
