const router = require('express').Router();
const { body, param } = require('express-validator');

const { protect } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const ctrl = require('./comment.controller');

const requestIdRule = [param('requestId').isMongoId().withMessage('Invalid request id')];

const createRules = [
  ...requestIdRule,
  body('text').trim().notEmpty().withMessage('Write a comment first')
    .isLength({ max: 500 }).withMessage('A comment can be at most 500 characters'),
];

// no role check here: the service lets in only the people involved in the request
router.get('/:requestId', protect, requestIdRule, validate, ctrl.list);
router.post('/:requestId', protect, createRules, validate, ctrl.create);

module.exports = router;
