const router = require('express').Router();
const { body, param, query } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const ctrl = require('./money.controller');

const idRule = param('id').isMongoId().withMessage('Invalid id');

// whole taka
function takaRule(field, max) {
  return body(field).isInt({ min: 1, max }).withMessage(`Enter a whole number from 1 to ${max.toLocaleString('en-IN')}`).toInt();
}

function textRule(field, max, message) {
  return body(field).isString().withMessage(message).trim().notEmpty().withMessage(message)
    .isLength({ max }).withMessage(`Use at most ${max} characters`);
}

// the admin account is the company: it owns flats, so it gets bills and rent like any owner
const payers = allow('resident', 'owner', 'admin');
const manager = allow('manager');

router.use(protect);

router.get('/mine', payers, ctrl.getMine);
router.post('/wallet', payers, takaRule('amount', 100000), validate, ctrl.addDemoMoney);
router.post('/monthly-bills/:id/pay', payers, idRule, validate, ctrl.payMonthlyBill);
router.post('/repair-bills/:id/pay', payers, idRule, validate, ctrl.payRepairBill);
router.post('/repair-bills/:id/add', payers, idRule, validate, ctrl.addToMonthlyBill);
router.post('/withdrawals', payers, [
  body('building').isMongoId().withMessage('Select a building'),
  takaRule('amount', 10000000),
  textRule('bankDetails', 300, 'Enter your bank details'),
], validate, ctrl.requestWithdrawal);

router.get('/bills', manager, ctrl.getBuildingBills);
router.post('/bills/generate', manager, ctrl.generateBills);
router.get('/tenancies', manager, ctrl.listTenancies);
router.put('/tenancies/:flatId', manager, [
  param('flatId').isMongoId().withMessage('Invalid flat id'),
  takaRule('rent', 1000000),
  body('since').isISO8601().withMessage('Enter the start date').toDate()
    .custom((date) => date <= new Date()).withMessage('The start date cannot be in the future'),
], validate, ctrl.setTenancy);
router.get('/withdrawals', manager, ctrl.listWithdrawals);
router.patch('/withdrawals/:id/disburse', manager, idRule, textRule('reference', 100, 'Enter the reference number'), validate, ctrl.disburse);
router.patch('/withdrawals/:id/decline', manager, idRule, textRule('reason', 300, 'Enter a reason'), validate, ctrl.decline);

router.get('/finance', allow('admin'), query('range').optional().isIn(['month', 'all']).withMessage('Invalid range'), validate, ctrl.getFinance);

module.exports = router;
