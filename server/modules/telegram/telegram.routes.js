const router = require('express').Router();

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const { TELEGRAM_ROLES } = require('../../shared/constants');
const ctrl = require('./telegram.controller');

router.use(protect, allow(...TELEGRAM_ROLES));

router.post('/link', ctrl.createLink);
router.get('/status', ctrl.getStatus);
router.delete('/link', ctrl.unlink);

module.exports = router;
