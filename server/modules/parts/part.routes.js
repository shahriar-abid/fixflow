const router = require('express').Router();
const { body, param } = require('express-validator');
const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const { STOCK_ACTIONS } = require('../../shared/constants');
const ctrl = require('./part.controller');

function wholeNumber(field, label) {
  return body(field)
    .custom((value) => typeof value === 'number' || typeof value === 'string')
    .isInt({ min: 0, max: Number.MAX_SAFE_INTEGER })
    .withMessage(`${label} must be a non-negative whole number`)
    .toInt();
}

const idRule = param('id').isMongoId().withMessage('Invalid part id');

function detailRules(editing = false) {
  const rules = [
    body('name').isString().trim().isLength({ min: 1, max: 80 }).withMessage('Enter a part name up to 80 characters'),
    ...['category', 'vendor', 'location'].map((field) =>
      body(field).optional().isString().trim().isLength({ max: 80 }).withMessage('Use at most 80 characters')
    ),
    wholeNumber('minStock', 'Low-stock threshold'),
    wholeNumber('unitCost', 'Unit cost'),
  ];
  return editing ? rules.map((rule) => rule.optional()) : rules;
}

const stockRules = [
  body('action').isString().isIn(STOCK_ACTIONS).withMessage('Select a stock action'),
  wholeNumber('quantity', 'Quantity')
    .custom((value, { req }) => req.body.action === 'Adjust' || value > 0)
    .withMessage('Quantity must be at least 1'),
  wholeNumber('previousStock', 'Previous stock').optional(),
  body('reason').optional().isString().trim().isLength({ max: 200 }).withMessage('Use at most 200 characters'),
];

router.use(protect, allow('manager'));
router.get('/', ctrl.list);
router.get('/:id', idRule, validate, ctrl.getOne);
router.post('/', detailRules(), wholeNumber('stock', 'Opening stock').optional(), validate, ctrl.create);
router.patch('/:id', idRule, detailRules(true),
  body('stock').not().exists().withMessage('Use Manage stock to change the quantity'), validate, ctrl.update);
router.post('/:id/stock', idRule, stockRules, validate, ctrl.recordStock);

module.exports = router;
