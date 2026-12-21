const router = require('express').Router();

const { protect } = require('../../middleware/auth');
const { getHome } = require('./home.service');

// every role gets its own data, always about the logged-in user
router.get('/', protect, async (req, res) => {
  res.json({ success: true, data: await getHome(req.user) });
});

module.exports = router;
