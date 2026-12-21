const router = require('express').Router();

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const ctrl = require('./telegram.controller');

router.use(protect, allow('resident'));

router.post('/link', ctrl.createLink);
router.get('/status', ctrl.getStatus);
router.delete('/link', ctrl.unlink);

module.exports = router;
