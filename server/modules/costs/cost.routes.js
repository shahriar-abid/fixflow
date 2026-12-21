// Member-4: URLs for job costs and the building fund, all under /api/costs
const router = require('express').Router();
const { body, param } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const ctrl = require('./cost.controller');

const idRule = [param('id').isMongoId().withMessage('Invalid id')];
const requestIdRule = [param('requestId').isMongoId().withMessage('Invalid request id')];

// whole taka, so integers only
const amountRule = body('amount')
  .isInt({ min: 1, max: 10000000 }).withMessage('Amount must be a whole number from 1 to 1,00,00,000')
  .toInt();

const extraRules = [
  ...requestIdRule,
  amountRule,
  body('reason').trim().notEmpty().withMessage('Write why more money is needed')
    .isLength({ max: 300 }).withMessage('Reason can be at most 300 characters'),
];

const expenseRules = [
  body('name').trim().notEmpty().withMessage('Write a name for this spending')
    .isLength({ max: 150 }).withMessage('Name can be at most 150 characters'),
  body('details').optional().trim().isLength({ max: 300 }).withMessage('Details can be at most 300 characters'),
  amountRule,
];

const JOB_ROLES = ['manager', 'resident', 'owner', 'vendor', 'technician'];

router.use(protect);

router.get('/jobs', allow(...JOB_ROLES), ctrl.listJobs);
router.get('/jobs/:requestId', allow(...JOB_ROLES), requestIdRule, validate, ctrl.getJob);
router.post('/jobs/:requestId/extra', allow('technician'), extraRules, validate, ctrl.requestExtra);
router.post('/jobs/:requestId/pay', allow('manager'), requestIdRule, validate, ctrl.payVendor);
router.post('/visit-fees/:id/pay', allow('manager'), idRule, validate, ctrl.payVisitFee);

// the service checks that the user is this job's handler
router.patch('/extra/:id/approve', allow('manager', 'resident', 'owner'), idRule, validate, ctrl.approveExtra);
router.patch('/extra/:id/reject', allow('manager', 'resident', 'owner'), idRule, validate, ctrl.rejectExtra);

router.get('/fund', allow('manager'), ctrl.getFund);
router.post('/fund/expenses', allow('manager'), expenseRules, validate, ctrl.addExpense);

router.get('/payments', allow('vendor'), ctrl.listPayments);

module.exports = router;
