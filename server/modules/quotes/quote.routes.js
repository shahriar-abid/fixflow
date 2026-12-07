const router = require('express').Router();
const { body, param } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const ctrl = require('./quote.controller');

const idRule = [param('id').isMongoId().withMessage('Invalid quote id')];
const requestIdRule = [param('requestId').isMongoId().withMessage('Invalid request id')];

// whole taka, so integers only. toInt() turns "500" into 500.
const createRules = [
  body('request').isMongoId().withMessage('Select a job'),
  body('diagnosis').trim().notEmpty().withMessage('Write what you found')
    .isLength({ max: 500 }).withMessage('Diagnosis can be at most 500 characters'),
  body('visitFee').isInt({ min: 0 }).withMessage('Visit fee must be a whole number, 0 or more').toInt(),
  body('labour').isInt({ min: 0 }).withMessage('Labour must be a whole number, 0 or more').toInt(),
  body('parts').isInt({ min: 0 }).withMessage('Parts must be a whole number, 0 or more').toInt(),
  body('note').optional().trim().isLength({ max: 300 }).withMessage('Note can be at most 300 characters'),
];

const offerRules = [
  ...idRule,
  body('amount').isInt({ min: 1 }).withMessage('Amount must be a whole number above 0').toInt(),
  body('note').optional().trim().isLength({ max: 300 }).withMessage('Note can be at most 300 characters'),
];

const rejectRules = [
  ...idRule,
  body('note').optional().trim().isLength({ max: 300 }).withMessage('Note can be at most 300 characters'),
];

router.use(protect);

// before "/:id" routes, so "jobs" and "request" are not read as ids
router.get('/jobs', allow('technician'), ctrl.listJobs);
router.get('/request/:requestId', allow('manager', 'resident', 'owner', 'vendor', 'technician'), requestIdRule, validate, ctrl.listForRequest);
router.patch('/request/:requestId/take-over', allow('manager'), requestIdRule, validate, ctrl.takeOver);

router.get('/', allow('manager', 'resident', 'owner', 'vendor', 'technician'), ctrl.list);
router.post('/', allow('technician'), createRules, validate, ctrl.create);

// the service checks that the user is this job's handler
router.patch('/:id/accept', allow('manager', 'resident', 'owner'), idRule, validate, ctrl.accept);
router.patch('/:id/reject', allow('manager', 'resident', 'owner'), rejectRules, validate, ctrl.reject);
router.patch('/:id/counter', allow('manager', 'resident', 'owner'), offerRules, validate, ctrl.counter);

router.patch('/:id/revise', allow('vendor', 'technician'), offerRules, validate, ctrl.revise);

module.exports = router;
