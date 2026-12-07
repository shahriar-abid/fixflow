const router = require('express').Router();

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const ctrl = require('./vendor.controller');

router.get('/', protect, allow('manager'), ctrl.list);
router.get('/technicians', protect, allow('vendor'), ctrl.listMyTechnicians);

module.exports = router;
