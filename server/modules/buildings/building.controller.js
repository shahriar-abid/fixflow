const buildingService = require('./building.service');
const myFlatsService = require('./myFlats.service');

async function list(req, res) {
  const buildings = await buildingService.listBuildings();
  res.json({ success: true, data: buildings });
}

async function listFlats(req, res) {
  const flats = await buildingService.listFlats(req.user, req.params.id);
  res.json({ success: true, data: flats });
}

async function create(req, res) {
  const building = await buildingService.createBuilding(req.body);
  res.status(201).json({ success: true, data: building, message: 'Building added' });
}

async function update(req, res) {
  const building = await buildingService.updateBuilding(req.params.id, req.body);
  res.json({ success: true, data: building, message: 'Building saved' });
}

async function setManager(req, res) {
  const building = await buildingService.setManager(req.params.id, req.body.manager);
  res.json({ success: true, data: building, message: 'Manager assigned' });
}

async function createFlat(req, res) {
  const flat = await buildingService.createFlat(req.user, req.params.id, req.body);
  res.status(201).json({ success: true, data: flat, message: `Flat ${flat.no} added` });
}

async function updateFlat(req, res) {
  const flat = await buildingService.updateFlat(req.user, req.params.id, req.params.flatId, req.body);
  res.json({ success: true, data: flat, message: 'Flat saved' });
}

async function setOccupant(req, res) {
  const flat = await buildingService.setOccupant(req.user, req.params.id, req.params.flatId, req.body.user);
  res.json({ success: true, data: flat, message: flat.occupant ? 'Moved in' : 'Moved out' });
}

async function setOwner(req, res) {
  const flat = await buildingService.setOwner(req.user, req.params.id, req.params.flatId, req.body.user);
  res.json({ success: true, data: flat, message: 'Owner changed' });
}

async function listMine(req, res) {
  const flats = await myFlatsService.listMyFlats(req.user);
  res.json({ success: true, data: flats });
}

async function getMine(req, res) {
  const flat = await myFlatsService.getMyFlat(req.user, req.params.flatId);
  res.json({ success: true, data: flat });
}

module.exports = { list, listFlats, create, update, setManager, createFlat, updateFlat, setOccupant, setOwner, listMine, getMine };
