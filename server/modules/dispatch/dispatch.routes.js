const router = require('express').Router();
const { body, param, query } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const upload = require('../../middleware/upload');
const { REQUEST_STATUS, PRIORITIES, BILL_TO, MAX_PHOTOS } = require('../../shared/constants');
const ctrl = require('./dispatch.controller');

const idRule = [param('id').isMongoId().withMessage('Invalid request id')];

const listRules = [
  query('status').optional().isIn(Object.values(REQUEST_STATUS)).withMessage('Unknown status'),
];

const approveRules = [
  ...idRule,
  body('priority').isIn(PRIORITIES).withMessage('Select a priority'),
  // not needed for a common-area request, the service sets "fund" there
  body('billTo').optional({ values: 'falsy' }).isIn(BILL_TO).withMessage('Choose who pays'),
  body('asset').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid asset'),
];

const rejectRules = [
  ...idRule,
  body('reason').trim().notEmpty().withMessage('Give a reason the resident can read')
    .isLength({ max: 500 }).withMessage('Reason can be at most 500 characters'),
];

const sendRules = [
  ...idRule,
  body('vendor').isMongoId().withMessage('Select a vendor'),
  body('note').optional().trim().isLength({ max: 300 }).withMessage('Note can be at most 300 characters'),
];

const visitRules = [
  ...idRule,
  param('kind').isIn(['inspection', 'repair']).withMessage('Invalid visit type'),
];

function timeRule(field) {
  return body(field).isString().bail()
    .isISO8601({ strict: true, strictSeparator: true }).withMessage('Choose a valid date and time').bail()
    .custom((value) => value.includes('T') && Number.isFinite(Date.parse(value)))
    .withMessage('Choose a date and time').toDate();
}

const slotRules = [timeRule('at'), timeRule('endAt')];

const assignRules = [
  ...idRule,
  body('technician').isMongoId().withMessage('Select a technician'),
  ...slotRules,
];

const rescheduleRules = [
  ...visitRules,
  timeRule('wantAt'),
  body('reason').isString().trim().notEmpty().withMessage('Give a reason for rescheduling')
    .isLength({ max: 300 }).withMessage('Reason can be at most 300 characters'),
];

const declineRules = [
  ...idRule,
  body('reason').trim().notEmpty().withMessage('Give the manager a reason')
    .isLength({ max: 300 }).withMessage('Reason can be at most 300 characters'),
];

router.use(protect);

// manager
router.get('/requests', allow('manager'), listRules, validate, ctrl.listForManager);
router.patch('/requests/:id/approve', allow('manager'), approveRules, validate, ctrl.approve);
router.patch('/requests/:id/reject', allow('manager'), rejectRules, validate, ctrl.reject);
router.patch('/requests/:id/send', allow('manager'), sendRules, validate, ctrl.send);

// vendor
router.get('/jobs', allow('vendor'), ctrl.listVendorJobs);
router.get('/technicians', allow('vendor'), ctrl.listVendorTechnicians);
router.patch('/jobs/:id/assign', allow('vendor'), assignRules, validate, ctrl.assign);
router.patch('/jobs/:id/visits/:kind', allow('vendor'), visitRules, slotRules, validate, ctrl.schedule);
router.patch('/jobs/:id/decline', allow('vendor'), declineRules, validate, ctrl.decline);

router.patch('/requests/:id/visits/:kind/reschedule', allow('resident'), rescheduleRules, validate, ctrl.requestReschedule);

router.get('/daily-task', allow('technician'), ctrl.dailyTask);
router.get('/jobs/:id/work', allow('technician'), idRule, validate, ctrl.getWork);
router.patch('/jobs/:id/work/:action', allow('technician'), idRule,
  param('action').isIn(['start', 'save', 'submit']).withMessage('Invalid work action'),
  validate,
  upload.fields([{ name: 'before', maxCount: MAX_PHOTOS }, { name: 'after', maxCount: MAX_PHOTOS }]),
  body('version').isInt({ min: 0 }).toInt(), validate, ctrl.updateWork);
router.post('/calendar/connect', allow('technician'), ctrl.connectCalendar);
router.post('/calendar/sync', allow('technician'), ctrl.syncCalendar);
router.delete('/calendar', allow('technician'), ctrl.disconnectCalendar);

module.exports = router;
