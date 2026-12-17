const AppError = require('../../shared/AppError');
const User = require('../auth/user.model');
const Building = require('../buildings/building.model');
const Flat = require('../buildings/flat.model');

// The building a user is looking at, and what they are there.
// A manager has one building; others belong to every building where they live or own a flat.
async function findBoard(user, selectedId) {
  const isManager = user.role === 'manager';
  const flats = isManager ? [] : await Flat.find({ $or: [{ occupant: user._id }, { owner: user._id }] });
  const ids = isManager ? [user.building] : flats.map((flat) => flat.building);
  const buildings = await Building.find({ _id: { $in: ids } }).select('name manager').sort('name');

  const building = selectedId ? buildings.find((one) => one.id === selectedId) : buildings[0];
  if (!building) throw new AppError(403, 'You do not belong to this building');

  // the badge counts only where the person owns a flat
  const ownsHere = flats.some((flat) => flat.building.equals(building._id) && flat.owner.equals(user._id));
  return { buildings, building, isManager, isCommittee: Boolean(user.committee) && ownsHere };
}

function managerOnly(board) {
  if (!board.isManager) throw new AppError(403, 'Only the building manager can do this');
}

// everyone who lives or owns a flat here, each once, without the company account
async function findMembers(buildingId) {
  const flats = await Flat.find({ building: buildingId });
  const ids = flats.flatMap((flat) => [flat.owner, flat.occupant]).filter(Boolean);
  return User.find({ _id: { $in: ids }, role: { $ne: 'admin' } }).sort('name').select('name role committee');
}

module.exports = { findBoard, managerOnly, findMembers };
