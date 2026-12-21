const buildingService = require('./building.service');

async function list(req, res) {
  const buildings = await buildingService.listBuildings();
  res.json({ success: true, data: buildings });
}

async function listFlats(req, res) {
  const flats = await buildingService.listFlats(req.params.id);
  res.json({ success: true, data: flats });
}

module.exports = { list, listFlats };
