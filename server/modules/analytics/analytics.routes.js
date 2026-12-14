// Member-4: URL for the manager's analytics, under /api/analytics
const router = require('express').Router();

const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const ctrl = require('./analytics.controller');

router.get('/', protect, allow('manager'), ctrl.getDashboard);

module.exports = router;
