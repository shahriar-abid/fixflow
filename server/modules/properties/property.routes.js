const router = require('express').Router();
const ctrl = require('./property.controller');

// Public: the signup page needs these before the user has a token
router.get('/', ctrl.list);
router.get('/:id/units', ctrl.listUnits);

// TODO (common work): admin routes, for example
// router.post('/', protect, allow('admin'), rules, validate, ctrl.create);

module.exports = router;
