const router = require('express').Router();
const { protect } = require('../../middleware/auth');
const ctrl = require('./building.controller');

router.get('/', protect, ctrl.list);
router.get('/:id/flats', protect, ctrl.listFlats);

module.exports = router;
