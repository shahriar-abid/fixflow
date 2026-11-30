const router = require('express').Router();
const { body } = require('express-validator');

const { protect } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const ctrl = require('./auth.controller');

const signupRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').trim().isEmail().withMessage('Enter a valid email'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ min: 6, max: 20 }).withMessage('Enter a valid phone number'),
  body('unit').isMongoId().withMessage('Select your unit'),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Enter a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
];

const updateMeRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ min: 6, max: 20 }).withMessage('Enter a valid phone number'),
];

router.post('/signup', signupRules, validate, ctrl.signup);
router.post('/login', loginRules, validate, ctrl.login);
router.get('/me', protect, ctrl.getMe);
router.patch('/me', protect, updateMeRules, validate, ctrl.updateMe);

module.exports = router;
