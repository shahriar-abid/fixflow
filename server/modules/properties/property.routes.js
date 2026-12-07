const router = require('express').Router();
const { protect } = require('../../middleware/auth');
const ctrl = require('./property.controller');

router.get('/', protect, ctrl.list);
router.get('/:id/units', protect, ctrl.listUnits);

module.exports = router;
