const AppError = require('../../shared/AppError');
const { REQUEST_STATUS: S } = require('../../shared/constants');
const User = require('../auth/user.model');
const RepairBill = require('../money/repairBill.model');
const Tenancy = require('../money/tenancy.model');
const Request = require('../requests/request.model');
const Building = require('./building.model');
const Flat = require('./flat.model');

function listBuildings() {
  return Building.find().sort('name').populate('manager', 'name');
}

async function findBuilding(id) {
  const building = await Building.findById(id);
  if (!building) throw new AppError(404, 'Building not found');
  return building;
}

async function listFlats(user, buildingId) {
  await checkAccess(user, buildingId);
  return Flat.find({ building: buildingId }).sort('no').populate('owner', 'name role').populate('occupant', 'name');
}

// Admin: buildings and their managers

function createBuilding(data) {
  const { name, area, address, serviceCharge, telegramChannel } = data;
  return Building.create({ name, area, address, serviceCharge, telegramChannel });
}

async function updateBuilding(id, data) {
  const building = await findBuilding(id);
  for (const field of ['name', 'area', 'address', 'serviceCharge', 'telegramChannel']) {
    if (data[field] !== undefined) building[field] = data[field];
  }
  return building.save();
}

// A manager runs one building. The new one leaves their old building,
// and the manager who was here is left without one.
async function setManager(buildingId, managerId) {
  const building = await findBuilding(buildingId);
  const manager = await User.findById(managerId);
  if (!manager || manager.role !== 'manager' || !manager.isActive) {
    throw new AppError(400, 'Select an active manager');
  }

  await User.updateMany({ role: 'manager', building: building._id }, { $unset: { building: 1 } });
  await Building.updateMany({ manager: manager._id }, { manager: null });

  // written directly: save() would skip a value that looks unchanged
  await User.updateOne({ _id: manager._id }, { building: building._id });
  return Building.findByIdAndUpdate(building._id, { manager: manager._id }, { returnDocument: 'after' });
}

// Manager (own building) and admin (any building): flats and who is linked to them

async function checkAccess(user, buildingId) {
  await findBuilding(buildingId);
  if (user.role === 'manager' && !(user.building && user.building.equals(buildingId))) {
    throw new AppError(403, 'This is not your building');
  }
}

async function findFlat(user, buildingId, flatId) {
  await checkAccess(user, buildingId);
  const flat = await Flat.findOne({ _id: flatId, building: buildingId });
  if (!flat) throw new AppError(404, 'Flat not found');
  return flat;
}

async function checkFlatNo(buildingId, no, ownId = null) {
  if (await Flat.exists({ building: buildingId, no, _id: { $ne: ownId } })) {
    throw new AppError(409, `Flat ${no} already exists in this building`);
  }
}

// the company owns a new flat until it is given to an owner
async function createFlat(user, buildingId, { no, floor }) {
  await checkAccess(user, buildingId);
  await checkFlatNo(buildingId, no);
  const company = await User.findOne({ role: 'admin' });
  return Flat.create({ building: buildingId, no, floor, owner: company._id });
}

async function updateFlat(user, buildingId, flatId, { no, floor }) {
  const flat = await findFlat(user, buildingId, flatId);
  await checkFlatNo(buildingId, no, flat._id);
  flat.no = no;
  flat.floor = floor;
  return flat.save();
}

// the occupant or owner may be paying for a repair, so they cannot change in the middle of one
async function checkNoOpenRequests(flat) {
  const open = await Request.findOne({ flat: flat._id, status: { $nin: [S.REJECTED, S.CANCELLED, S.COMPLETED] } });
  if (open) throw new AppError(409, `Flat ${flat.no} has an open request (${open.code}). Finish it first.`);
}

// the rent stops when the tenant leaves, or becomes the owner
function endTenancy(flat) {
  return Tenancy.updateMany({ flat: flat._id, endedAt: null }, { endedAt: new Date() });
}

// userId null = the occupant moves out
async function setOccupant(user, buildingId, flatId, userId) {
  const flat = await findFlat(user, buildingId, flatId);

  if (!userId) {
    await checkNoOpenRequests(flat);
    await endTenancy(flat);
    // they get no more monthly bills here, so repair bills waiting for one are due now
    await RepairBill.updateMany({ flat: flat._id, payer: flat.occupant, status: 'Added' }, { status: 'Unpaid' });
    flat.occupant = null;
    return flat.save();
  }

  if (flat.occupant) throw new AppError(409, 'Someone already lives in this flat');
  const resident = await User.findById(userId);
  if (!resident || resident.role !== 'resident' || !resident.isActive) {
    throw new AppError(400, 'Select an active resident');
  }
  const home = await Flat.findOne({ occupant: resident._id });
  if (home) throw new AppError(409, `${resident.name} already lives in flat ${home.no}`);

  flat.occupant = resident._id;
  return flat.save();
}

// userId null = the company owns it again
async function setOwner(user, buildingId, flatId, userId) {
  const flat = await findFlat(user, buildingId, flatId);

  let owner;
  if (userId) {
    owner = await User.findById(userId);
    // a resident can also own flats
    if (!owner || !['owner', 'resident'].includes(owner.role) || !owner.isActive) {
      throw new AppError(400, 'Select an active owner or resident');
    }
  } else {
    owner = await User.findOne({ role: 'admin' });
  }

  await checkNoOpenRequests(flat);
  if (owner._id.equals(flat.occupant)) await endTenancy(flat);
  flat.owner = owner._id;
  return flat.save();
}

module.exports = {
  listBuildings,
  listFlats,
  createBuilding,
  updateBuilding,
  setManager,
  createFlat,
  updateFlat,
  setOccupant,
  setOwner,
  checkNoOpenRequests,
};
