const router = require('express').Router();
const { body, param } = require('express-validator');

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const validate = require('../../middleware/validate');
const { findBoard } = require('./community.access');
const ctrl = require('./community.controller');

const idRule = param('id').isMongoId().withMessage('Invalid id');

function textRule(field, max, message) {
  return body(field).isString().withMessage(message).trim().notEmpty().withMessage(message)
    .isLength({ max }).withMessage(`Use at most ${max} characters`);
}

// a date from the form, later than now
function futureRule(field, message) {
  return body(field).isISO8601().withMessage(message).toDate().custom((date) => date > new Date()).withMessage('Choose a time in the future');
}

// ?building= picks the building for someone with flats in several
router.use(protect, allow('manager', 'resident', 'owner'), async (req, res, next) => {
  req.board = await findBoard(req.user, req.query.building);
  next();
});

router.get('/', ctrl.getBoard);
router.get('/committee', ctrl.getCommittee);

router.get('/notices', ctrl.listNotices);
router.post('/notices', [
  textRule('title', 120, 'Enter a title'),
  textRule('body', 1000, 'Write the notice'),
  futureRule('until', 'Enter a valid end date').optional({ values: 'falsy' }),
], validate, ctrl.createNotice);
router.delete('/notices/:id', idRule, validate, ctrl.deleteNotice);

router.get('/complaints', ctrl.listComplaints);
router.post('/complaints', textRule('title', 120, 'Enter a title'), textRule('body', 1000, 'Describe the problem'), validate, ctrl.createComplaint);
router.get('/complaints/:id', idRule, validate, ctrl.getComplaint);
router.post('/complaints/:id/replies', idRule, textRule('text', 500, 'Write a reply first'), validate, ctrl.replyToComplaint);
router.patch('/complaints/:id/resolve', idRule, validate, ctrl.resolveComplaint);
router.post('/complaints/:id/topic', idRule, validate, ctrl.makeTopic);

router.get('/meetings', ctrl.getMeetings);
router.put('/meetings/next', [
  futureRule('at', 'Choose the date and time'),
  textRule('place', 120, 'Enter the place'),
  body('topics').isArray({ max: 30 }).withMessage('Invalid agenda'),
  body('topics.*').isMongoId().withMessage('Invalid topic'),
], validate, ctrl.saveMeeting);
router.patch('/meetings/:id/close', idRule, textRule('notes', 2000, 'Write the meeting notes'), validate, ctrl.closeMeeting);

router.post('/topics', [
  textRule('title', 120, 'Enter a topic'),
  body('details').optional().isString().trim().isLength({ max: 1000 }).withMessage('Use at most 1000 characters'),
], validate, ctrl.suggestTopic);
router.patch('/topics/:id/decision', [
  idRule,
  textRule('decision', 1000, 'Write what was decided'),
  body('actions').isArray({ max: 10 }).withMessage('Add at most 10 action items'),
  textRule('actions.*.what', 200, 'Write what has to be done'),
  textRule('actions.*.who', 80, 'Write who does it'),
  body('actions.*.by').isISO8601().withMessage('Choose a date').toDate(),
], validate, ctrl.decide);

module.exports = router;
