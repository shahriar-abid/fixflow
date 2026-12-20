const router = require('express').Router();
const { body } = require('express-validator');

const { protect } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const { MIN_PASSWORD } = require('../../shared/constants');
const ctrl = require('./auth.controller');

const loginRules = [
  body('email').trim().isEmail().withMessage('Enter a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
];

const updateMeRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ min: 6, max: 20 }).withMessage('Enter a valid phone number'),
];

const passwordRules = [
  body('currentPassword').notEmpty().withMessage('Enter your current password'),
  body('newPassword').isLength({ min: MIN_PASSWORD }).withMessage(`New password must be at least ${MIN_PASSWORD} characters`),
];

router.post('/login', loginRules, validate, ctrl.login);
router.get('/me', protect, ctrl.getMe);
router.patch('/me', protect, updateMeRules, validate, ctrl.updateMe);
router.patch('/password', protect, passwordRules, validate, ctrl.changePassword);

module.exports = router;
