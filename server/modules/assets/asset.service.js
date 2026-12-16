const AppError = require('../../shared/AppError');
const { nextNumber } = require('../../shared/counter.model');
const User = require('../auth/user.model');
const Flat = require('../buildings/flat.model');
const Request = require('../requests/request.model');
const Asset = require('./asset.model');

const { REQUEST_STATUS: S } = require('../../shared/constants');

const DAY_MS = 24 * 60 * 60 * 1000;
const EXPIRING_DAYS = 30;

// fields the manager can type in the form
const FORM_FIELDS = ['name', 'type', 'flat', 'location', 'model', 'installDate', 'warrantyEnd', 'supplier', 'serviceIntervalDays', 'lastServiceDate'];

// worked out from warrantyEnd, never stored
function warrantyStatus(asset) {
  if (!asset.warrantyEnd) return 'None';

  const daysLeft = (asset.warrantyEnd - new Date()) / DAY_MS;
  if (daysLeft < 0) return 'Expired';
  if (daysLeft <= EXPIRING_DAYS) return 'Expiring within 30 days';
  return 'Active';
}

// last service + interval, never stored
function nextServiceDue(asset) {
  if (!asset.lastServiceDate || !asset.serviceIntervalDays) return null;

  const due = new Date(asset.lastServiceDate);
  due.setDate(due.getDate() + asset.serviceIntervalDays);
  return due;
}

// the asset as the pages get it: stored fields plus the two calculated ones
function forClient(asset) {
  const data = asset.toObject();
  data.warrantyStatus = warrantyStatus(asset);
  data.nextServiceDue = nextServiceDue(asset);
  return data;
}

function managerBuilding(user) {
  if (!user.building) throw new AppError(403, 'Your account is not linked to a building');
  return user.building;
}

// 404 if missing, 403 if it is in another manager's building
async function findOwnAsset(user, id) {
  const asset = await Asset.findById(id).populate('flat', 'no floor').populate('supplier', 'name phone');
  if (!asset) throw new AppError(404, 'Asset not found');
  if (!asset.building.equals(managerBuilding(user))) {
    throw new AppError(403, 'This asset is not in your building');
  }
  return asset;
}

// the form sends "" for an empty field
function cleanValue(value) {
  return value === '' ? null : value;
}

// the flat must be in the manager's building, the supplier must be a vendor
async function checkLinks(user, data) {
  if (data.flat) {
    const flat = await Flat.findById(data.flat);
    if (!flat) throw new AppError(404, 'Flat not found');
    if (!flat.building.equals(managerBuilding(user))) throw new AppError(403, 'This flat is not in your building');
  }
  if (data.supplier) {
    const supplier = await User.findById(data.supplier);
    if (!supplier || supplier.role !== 'vendor') throw new AppError(400, 'The supplier must be a vendor');
  }
}

function checkDates(asset) {
  if (asset.installDate && asset.warrantyEnd && asset.warrantyEnd < asset.installDate) {
    throw new AppError(400, 'Validation failed', [{ field: 'warrantyEnd', message: 'Warranty cannot end before the install date' }]);
  }
}

async function listAssets(user) {
  const assets = await Asset.find({ building: managerBuilding(user) })
    .sort('code')
    .populate('flat', 'no')
    .populate('supplier', 'name');

  return assets.map(forClient);
}

// the asset plus every request linked to it (its repair history)
async function getAsset(user, id) {
  const asset = await findOwnAsset(user, id);
  const repairs = await Request.find({ asset: asset._id }).sort({ createdAt: -1 }).select('code title status createdAt');

  const data = forClient(asset);
  data.repairs = repairs;
  return data;
}

async function maintenanceHistory(user, id) {
  const asset = await Asset.findById(id).populate('flat', 'no').populate('supplier', 'name');
  if (!asset) throw new AppError(404, 'Asset not found');
  const filter = { asset: asset._id, building: asset.building };
  const manager = user.role === 'manager';
  const allowed = manager
    ? asset.building.equals(managerBuilding(user))
    : user.role === 'technician' && await Request.exists({
      ...filter, technician: user._id, status: { $nin: [S.CANCELLED, S.REJECTED] },
    });
  if (!allowed) throw new AppError(403, 'You do not have access to this asset.');

  const jobs = await Request.find(filter)
    .select('code title status createdAt completedAt preventiveDue technician inspectionVisit.at repairVisit.at +work')
    .sort({ createdAt: -1 })
    .lean();

  // Share submitted service details without exposing drafts, prices or private request data.
  const history = jobs.map(({ work, technician, ...job }) => {
    const item = { ...job, canOpen: manager || Boolean(technician?.equals(user._id)) };
    if (work?.submittedAt) {
      item.report = {
        submittedAt: work.submittedAt,
        diagnosis: work.diagnosis,
        notes: work.completionNotes,
        parts: [
          ...(work.buildingParts || []).map(({ name, quantity }) => ({ name, quantity, source: 'Building stock' })),
          ...(work.broughtParts || []).map(({ name, quantity }) => ({ name, quantity, source: 'Technician' })),
        ],
      };
    }
    return item;
  });
  return { asset: forClient(asset), jobs: history };
}

async function createAsset(user, data) {
  await checkLinks(user, data);

  const asset = new Asset({ building: managerBuilding(user) });
  for (const field of FORM_FIELDS) {
    if (data[field] !== undefined) asset[field] = cleanValue(data[field]);
  }
  checkDates(asset);

  // 1 -> AST-0001
  const number = await nextNumber('asset');
  asset.code = `AST-${String(number).padStart(4, '0')}`;
  await asset.save();

  return forClient(asset);
}

async function updateAsset(user, id, data) {
  const asset = await findOwnAsset(user, id);
  await checkLinks(user, data);

  // only the fields that were sent
  for (const field of FORM_FIELDS) {
    if (data[field] !== undefined) asset[field] = cleanValue(data[field]);
  }
  if (data.status) asset.status = data.status;
  checkDates(asset);

  await asset.save();
  return forClient(asset);
}

async function retireAsset(user, id) {
  const asset = await findOwnAsset(user, id);
  if (asset.status === 'Retired') throw new AppError(409, 'This asset is already retired');

  asset.status = 'Retired';
  await asset.save();
  return forClient(asset);
}

// an asset with repair history is kept: it can only be retired
async function deleteAsset(user, id) {
  const asset = await findOwnAsset(user, id);

  const linked = await Request.countDocuments({ asset: asset._id });
  if (linked > 0) {
    throw new AppError(409, `This asset has ${linked} linked request(s). Retire it instead of deleting it.`);
  }

  await asset.deleteOne();
}

// vendors for the "supplier" dropdown
function listSuppliers() {
  return User.find({ role: 'vendor', isActive: true }).sort('name').select('name services');
}

module.exports = {
  warrantyStatus,
  nextServiceDue,
  listAssets,
  getAsset,
  maintenanceHistory,
  createAsset,
  updateAsset,
  retireAsset,
  deleteAsset,
  listSuppliers,
};
