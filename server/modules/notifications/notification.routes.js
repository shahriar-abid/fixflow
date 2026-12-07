const router = require('express').Router();
const { param } = require('express-validator');

const { protect } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const ctrl = require('./notification.controller');

const idRule = [param('id').isMongoId().withMessage('Invalid notification id')];

router.get('/', protect, ctrl.listMine);
router.patch('/:id/read', protect, idRule, validate, ctrl.markRead);

module.exports = router;
