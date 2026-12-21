const router = require('express').Router();
const { protect } = require('../../middleware/auth');
const { allow } = require('../../middleware/role');
const upload = require('../../middleware/upload');
const AppError = require('../../shared/AppError');
const { MAX_PHOTOS } = require('../../shared/constants');
const weather = require('../../weather_api');
const service = require('./inspection.service');

const manager = allow('manager');
router.use(protect);
router.get('/', allow('manager', 'technician'), async (req, res) => {
  res.json({ success: true, data: await service.list(req.user) });
});

router.put('/location', manager, async (req, res) => {
  const { latitude, longitude } = req.body || {};
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw new AppError(400, 'Enter valid coordinates');
  }
  const building = await service.ownBuilding(req.user);
  building.set({ latitude, longitude, forecast: undefined });
  await building.save();
  res.json({ success: true, message: 'Location saved' });
});

router.post('/check', manager, async (req, res) => {
  const alerts = await weather.checkWeather(await service.ownBuilding(req.user));
  res.json({ success: true, data: alerts[0]?._id, message: alerts.length ? 'Forecast updated' : 'No weather alerts in the next 48 hours' });
});

router.post('/demo', manager, async (req, res) => {
  if (!service.demoEnabled) throw new AppError(403, 'Demo Weather is turned off on this server');
  const alert = await weather.simulate(await service.ownBuilding(req.user), req.body?.condition);
  res.status(201).json({ success: true, data: alert._id, message: 'Demo checklist created' });
});

router.post('/:id/:phase/assign', manager, async (req, res) => {
  await service.assign(req.user, req.params, req.body?.technician);
  res.json({ success: true, message: 'Inspector assigned' });
});

router.post('/:id/:phase/decline', allow('technician'), async (req, res) => {
  await service.decline(req.user, req.params, req.body?.reason);
  res.json({ success: true, message: 'Inspection declined. Manager notified.' });
});

router.post('/:id/:phase/items', manager, async (req, res) => {
  await service.changeItems(req.user, req.params, req.body || {});
  res.json({ success: true, message: 'Checklist updated for both checks' });
});

router.post('/:id/:phase/cancel', manager, async (req, res) => {
  await service.cancel(req.user, req.params);
  res.json({ success: true, message: 'Inspection cancelled' });
});

router.post('/:id/:phase/report', allow('technician'), upload.array('photos', MAX_PHOTOS), async (req, res) => {
  await service.submit(req.user, req.params, req.body || {}, req.files || []);
  res.json({ success: true, message: 'Inspection report submitted' });
});

router.post('/:id/:phase/review', manager, async (req, res) => {
  await service.review(req.user, req.params);
  res.json({ success: true, message: 'Report reviewed' });
});

router.post('/:id/:phase/damage/:item', manager, async (req, res) => {
  const request = await service.createRequest(req.user, req.params);
  res.json({ success: true, request, message: 'Request submitted for approval' });
});

module.exports = router;
