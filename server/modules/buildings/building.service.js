const AppError = require('../../shared/AppError');
const Building = require('./building.model');
const Flat = require('./flat.model');

function listBuildings() {
  return Building.find().sort('name').populate('manager', 'name');
}

async function listFlats(buildingId) {
  const building = await Building.findById(buildingId);
  if (!building) throw new AppError(404, 'Building not found');

  return Flat.find({ building: buildingId }).sort('no').populate('owner', 'name').populate('occupant', 'name');
}

module.exports = { listBuildings, listFlats };
