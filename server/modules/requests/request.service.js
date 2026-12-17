const AppError = require('../../shared/AppError');
const { REQUEST_STATUS, REOPEN_DAYS } = require('../../shared/constants');
const { nextNumber } = require('../../shared/counter.model');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../shared/uploadToCloudinary');
const Asset = require('../assets/asset.model');
const Building = require('../buildings/building.model');
const Flat = require('../buildings/flat.model');
const { createRepairBill, removeUnpaidRepairBill } = require('../money/bill.service');
const { notify, notifyMany } = require('../notifications/notification.service');
const Request = require('./request.model');
const { changeStatus } = require('./request.status');
const { involvedIds, isInvolved } = require('./request.access');

const MAX_PHOTOS = 5;
const PHOTO_FOLDER = 'fixflow/requests';
const DAY_MS = 24 * 60 * 60 * 1000;
// a request in one of these is finished, the rest are open
const CLOSED_STATUSES = [REQUEST_STATUS.CANCELLED, REQUEST_STATUS.REJECTED, REQUEST_STATUS.COMPLETED];

// a request with the names the pages show
function findRequestForClient(id) {
  return Request.findById(id)
    .populate('building', 'name area address')
    .populate('flat', 'no floor')
    .populate('asset', 'code name location')
    .populate('reportedBy', 'name phone')
    .populate('vendor', 'name')
    .populate('technician', 'name')
    .populate('statusHistory.by', 'name role');
}

// returns [{ url, publicId }]
async function uploadPhotos(files = []) {
  const photos = [];
  for (const file of files) {
    photos.push(await uploadToCloudinary(file, PHOTO_FOLDER));
  }
  return photos;
}

// for edit and cancel: 404 if missing, 403 if someone else's
async function findOwnRequest(user, id) {
  const request = await Request.findById(id);
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.reportedBy.equals(user._id)) {
    throw new AppError(403, 'You can only change your own requests');
  }
  return request;
}

// appliances a resident can pick when reporting: the ones in their own flat that are still in use
async function listMyFlatAssets(user) {
  const flat = await Flat.findOne({ occupant: user._id });
  if (!flat) return [];

  return Asset.find({ flat: flat._id, status: { $ne: 'Retired' } }).sort('name').select('code name type location');
}

// the picked appliance must be one of those; returns its id
async function checkFlatAsset(flatId, assetId) {
  const asset = await Asset.findById(assetId);
  if (!asset || !asset.flat || !asset.flat.equals(flatId) || asset.status === 'Retired') {
    throw new AppError(400, 'Validation failed', [{ field: 'asset', message: 'Pick an appliance from your own flat' }]);
  }
  return asset._id;
}

async function notifyManager(buildingId, text, requestId) {
  const building = await Building.findById(buildingId);
  if (building.manager) {
    await notify(building.manager, text, requestId);
  }
}

async function createRequest(user, data, files) {
  // the building comes from the flat they live in, for common areas too
  const flat = await Flat.findOne({ occupant: user._id });
  if (!flat) throw new AppError(403, 'Your account is not linked to a flat');

  const fields = {
    reportedBy: user._id,
    building: flat.building,
    scope: data.scope,
    category: data.category,
    priority: data.priority,
    title: data.title,
    description: data.description,
    preferredTech: data.preferredTech,
  };

  if (data.scope === 'flat') {
    fields.flat = flat._id;
    // the occupant pays by default, so they may handle the quote themselves
    fields.handler = data.handler || 'manager';
    fields.billTo = 'occupant';
    // the appliance is optional
    if (data.asset) fields.asset = await checkFlatAsset(flat._id, data.asset);
  } else {
    if (!data.area) {
      throw new AppError(400, 'Validation failed', [{ field: 'area', message: 'Select an area' }]);
    }
    fields.area = data.area;
    fields.floor = data.floor || null;
    // common areas are always handled by the manager and paid from the building fund
    fields.handler = 'manager';
    fields.billTo = 'fund';
  }

  fields.photos = await uploadPhotos(files);
  // 1 -> FX-1001
  fields.code = `FX-${1000 + (await nextNumber('request'))}`;
  // first history entry is written here: there is no status to move from yet
  fields.status = REQUEST_STATUS.SUBMITTED;
  fields.statusHistory = [{ status: REQUEST_STATUS.SUBMITTED, by: user._id, note: 'Request submitted' }];

  const request = await Request.create(fields);

  let text = `New request ${request.code} from ${user.name} (${flat.no}).`;
  if (request.scope === 'common') {
    text = `New common-area request ${request.code}: ${request.area}.`;
  }
  await notifyManager(request.building, text, request._id);

  return findRequestForClient(request._id);
}

// the resident's own requests plus the open common-area requests of their building,
// narrowed by the filters: status, place (flat / common), from and to (created dates)
async function listMyRequests(user, { page, limit, status, place, from, to }) {
  let visible = { reportedBy: user._id };

  const flat = await Flat.findOne({ occupant: user._id });
  if (flat) {
    visible = {
      $or: [
        { reportedBy: user._id },
        { building: flat.building, scope: 'common', status: { $nin: CLOSED_STATUSES } },
      ],
    };
  }

  // $and: what the resident may see, and what they filtered for
  const chosen = {};
  if (status) chosen.status = status;
  if (place) chosen.scope = place;
  if (from || to) {
    chosen.createdAt = {};
    // the dates are days in Dhaka (+06:00); "to" includes that whole day
    if (from) chosen.createdAt.$gte = new Date(`${from}T00:00:00+06:00`);
    if (to) chosen.createdAt.$lte = new Date(`${to}T23:59:59+06:00`);
  }
  const filter = { $and: [visible, chosen] };

  // one page of requests and the total count, at the same time
  const [requests, total] = await Promise.all([
    Request.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('building', 'name')
      .populate('flat', 'no')
      .populate('reportedBy', 'name'),
    Request.countDocuments(filter),
  ]);

  return { requests, meta: { page, limit, total } };
}

async function getRequestById(user, id) {
  // the access check works on plain ids, so it runs before the names are filled in
  const request = await Request.findById(id);
  if (!request) throw new AppError(404, 'Request not found');

  let allowed = user.role === 'admin' || (await isInvolved(user, request));

  // residents also see the common-area requests of their own building
  if (!allowed && user.role === 'resident' && request.scope === 'common') {
    const flat = await Flat.findOne({ occupant: user._id });
    allowed = Boolean(flat) && flat.building.equals(request.building);
  }

  if (!allowed) throw new AppError(403, 'You are not involved in this request');
  if (request.reportedBy.equals(user._id) && [REQUEST_STATUS.PENDING_VERIFICATION, REQUEST_STATUS.COMPLETED, REQUEST_STATUS.REOPENED].includes(request.status)) {
    return findRequestForClient(id).select('+work');
  }
  return findRequestForClient(id);
}

// open common-area requests of the resident's building, newest first
async function listBuildingIssues(user) {
  const flat = await Flat.findOne({ occupant: user._id });
  if (!flat) throw new AppError(403, 'Your account is not linked to a flat');

  return Request.find({ building: flat.building, scope: 'common', status: { $nin: CLOSED_STATUSES } })
    .sort({ createdAt: -1 })
    .populate('reportedBy', 'name');
}

// the open common-area request of the resident's own building, for "Me too"
async function findBuildingIssue(user, id) {
  const request = await Request.findById(id);
  if (!request) throw new AppError(404, 'Request not found');

  const flat = await Flat.findOne({ occupant: user._id });
  if (!flat || !flat.building.equals(request.building)) {
    throw new AppError(403, 'This request is not in your building');
  }
  if (request.scope !== 'common') throw new AppError(409, '"Me too" is only for common-area issues');
  if (CLOSED_STATUSES.includes(request.status)) throw new AppError(409, `This issue is already ${request.status}`);
  return request;
}

// a resident says the common-area issue affects them too, once
async function addMeToo(user, id) {
  const request = await findBuildingIssue(user, id);

  if (request.reportedBy.equals(user._id)) throw new AppError(409, 'You reported this issue yourself');
  if (request.meToo.some((personId) => personId.equals(user._id))) throw new AppError(409, 'You already pressed "Me too" on this issue');

  request.meToo.push(user._id);
  await request.save();

  // tell the reporter and the manager, never the person who pressed it
  const building = await Building.findById(request.building);
  const people = [request.reportedBy];
  if (building.manager) people.push(building.manager);
  const others = people.filter((personId) => !personId.equals(user._id));
  await notifyMany(others, `${request.code}: ${user.name} is also affected by "${request.title}".`, request._id);

  return request;
}

// pressing it again takes the resident off the list; nobody is notified
async function removeMeToo(user, id) {
  const request = await findBuildingIssue(user, id);

  if (!request.meToo.some((personId) => personId.equals(user._id))) {
    throw new AppError(409, 'You have not pressed "Me too" on this issue');
  }

  request.meToo = request.meToo.filter((personId) => !personId.equals(user._id));
  await request.save();
  return request;
}

// Submitted: plain edit. Rejected: edit and resend, the status goes back to Submitted.
// Returns { request, resent }.
async function updateRequest(user, id, data, files = []) {
  const request = await findOwnRequest(user, id);

  const isRejected = request.status === REQUEST_STATUS.REJECTED;
  if (request.status !== REQUEST_STATUS.SUBMITTED && !isRejected) {
    throw new AppError(409, `You can only edit a request while it is ${REQUEST_STATUS.SUBMITTED} or ${REQUEST_STATUS.REJECTED}`);
  }

  // only the fields that were sent
  for (const field of ['category', 'priority', 'title', 'description', 'preferredTech']) {
    if (data[field] !== undefined) request[field] = data[field];
  }
  if (request.scope === 'flat' && data.handler) {
    request.handler = data.handler;
  }
  // "" from the form means "no appliance"
  if (request.scope === 'flat' && data.asset !== undefined) {
    request.asset = data.asset ? await checkFlatAsset(request.flat, data.asset) : null;
  }
  if (request.scope === 'common') {
    if (data.area) request.area = data.area;
    if (data.floor !== undefined) request.floor = data.floor || null;
  }

  const removeIds = data.removePhotos || [];
  const keptPhotos = request.photos.filter((p) => !removeIds.includes(p.publicId));
  // only this request's own photos may be deleted
  const removedPhotos = request.photos.filter((p) => removeIds.includes(p.publicId));
  if (keptPhotos.length + files.length > MAX_PHOTOS) {
    throw new AppError(400, 'Validation failed', [
      { field: 'photos', message: `A request can have at most ${MAX_PHOTOS} photos` },
    ]);
  }
  const newPhotos = await uploadPhotos(files);
  request.photos = [...keptPhotos, ...newPhotos];

  if (isRejected) {
    // changeStatus saves the request with the edits
    await changeStatus(request, REQUEST_STATUS.SUBMITTED, user._id, 'Edited and resent');
    await notifyManager(request.building, `Request ${request.code} was edited and resent by ${user.name}.`, request._id);
  } else {
    await request.save();
  }

  // after the save; if Cloudinary fails the request is still correct
  for (const photo of removedPhotos) {
    deleteFromCloudinary(photo.publicId).catch((err) => console.error('Cloudinary delete failed:', err.message));
  }

  return { request: await findRequestForClient(request._id), resent: isRejected };
}

async function cancelRequest(user, id, reason) {
  const request = await findOwnRequest(user, id);

  // changeStatus blocks this too, but this message is clearer
  if (request.status !== REQUEST_STATUS.SUBMITTED) {
    throw new AppError(409, `You can only cancel a request while it is ${REQUEST_STATUS.SUBMITTED}`);
  }

  request.cancelReason = reason;
  await changeStatus(request, REQUEST_STATUS.CANCELLED, user._id, reason);
  await notifyManager(request.building, `Request ${request.code} was cancelled by ${user.name}.`, request._id);

  return findRequestForClient(request._id);
}

// manager, vendor and technician of the request, without the resident
async function notifyRepairTeam(request, text) {
  const ids = await involvedIds(request);
  const team = ids.filter((personId) => !personId.equals(request.reportedBy));
  await notifyMany(team, text, request._id);
}

// the resident says the repair worked
async function confirmRepair(user, id) {
  const request = await findOwnRequest(user, id);

  if (request.status !== REQUEST_STATUS.PENDING_VERIFICATION) {
    throw new AppError(409, `You can only confirm a repair while it is ${REQUEST_STATUS.PENDING_VERIFICATION}`);
  }

  request.completedAt = new Date();
  await changeStatus(request, REQUEST_STATUS.COMPLETED, user._id, 'Confirmed fixed by the resident');
  await createRepairBill(request);
  await notifyRepairTeam(request, `${request.code}: ${user.name} confirmed the repair. The job is Completed.`);

  return findRequestForClient(request._id);
}

// whole days left to reopen a completed repair, 0 when the time is over
function reopenDaysLeft(completedAt) {
  const deadline = completedAt.getTime() + REOPEN_DAYS * DAY_MS;
  const left = Math.ceil((deadline - Date.now()) / DAY_MS);
  return Math.max(left, 0);
}

// the resident says it is not fixed: while it waits for their check,
// or within REOPEN_DAYS after it was completed
async function reopenRequest(user, id, reason) {
  const request = await findOwnRequest(user, id);

  if (request.status === REQUEST_STATUS.COMPLETED) {
    if (!request.completedAt || reopenDaysLeft(request.completedAt) === 0) {
      throw new AppError(409, `A repair can only be reopened within ${REOPEN_DAYS} days of completion`);
    }
  } else if (request.status !== REQUEST_STATUS.PENDING_VERIFICATION) {
    throw new AppError(409, `You can only reopen a repair while it is ${REQUEST_STATUS.PENDING_VERIFICATION} or ${REQUEST_STATUS.COMPLETED}`);
  }

  request.reopen = { reason, at: new Date() };
  // the redo is rated again
  request.rating = undefined;
  await changeStatus(request, REQUEST_STATUS.REOPENED, user._id, reason);
  await removeUnpaidRepairBill(request._id);
  await notifyRepairTeam(request, `${request.code}: ${user.name} says it is not fixed. Reason: ${reason}`);

  return findRequestForClient(request._id);
}

// once per completed job; a reopen clears it so the redo is rated again
async function rateRepair(user, id, stars, comment) {
  const request = await findOwnRequest(user, id);

  if (request.status !== REQUEST_STATUS.COMPLETED) {
    throw new AppError(409, `You can only rate a repair once it is ${REQUEST_STATUS.COMPLETED}`);
  }
  if (request.rating && request.rating.stars) {
    throw new AppError(409, 'You have already rated this repair');
  }

  request.rating = { stars, comment };
  await request.save();
  await notifyRepairTeam(request, `${request.code}: ${user.name} rated the repair ${stars} out of 5.`);

  return findRequestForClient(request._id);
}

// for the manager's actions: 404 if missing, 403 if in another building
async function findManagedRequest(manager, id) {
  const request = await Request.findById(id);
  if (!request) throw new AppError(404, 'Request not found');
  if (!manager.building || !request.building.equals(manager.building)) {
    throw new AppError(403, 'This request is not in your building');
  }
  return request;
}

// the manager's jobs waiting for the resident's check, and the reopened ones, oldest first
function listJobsToClose(manager) {
  return Request.find({
    building: manager.building,
    status: { $in: [REQUEST_STATUS.PENDING_VERIFICATION, REQUEST_STATUS.REOPENED] },
  })
    .sort({ createdAt: 1 })
    .populate('flat', 'no')
    .populate('reportedBy', 'name')
    .populate('vendor', 'name');
}

// a reopened job goes back to Approved and is sent to a vendor again;
// sendToVendor clears the old technician and visits
async function sendBack(manager, id, note) {
  const request = await findManagedRequest(manager, id);

  if (request.status !== REQUEST_STATUS.REOPENED) {
    throw new AppError(409, `Only a ${REQUEST_STATUS.REOPENED} request can be sent back`);
  }

  // the redo is a new job for payment: the vendor is paid again when it is Completed
  request.vendorPaid = false;
  await changeStatus(request, REQUEST_STATUS.APPROVED, manager._id, note || 'Sent back to be fixed again');
  await notify(request.reportedBy, `${request.code}: the manager is sending your repair to be fixed again.`, request._id);

  return findRequestForClient(request._id);
}

// nothing completes on its own, so the manager can nudge the resident
async function remindResident(manager, id) {
  const request = await findManagedRequest(manager, id);

  if (request.status !== REQUEST_STATUS.PENDING_VERIFICATION) {
    throw new AppError(409, `You can only remind the resident while the request is ${REQUEST_STATUS.PENDING_VERIFICATION}`);
  }

  await notify(
    request.reportedBy,
    `${request.code}: please check the repair and confirm it is fixed, or say what is still wrong.`,
    request._id,
  );
}

module.exports = {
  confirmRepair,
  reopenRequest,
  rateRepair,
  sendBack,
  remindResident,
  listJobsToClose,
  createRequest,
  listMyRequests,
  getRequestById,
  updateRequest,
  cancelRequest,
  listBuildingIssues,
  listMyFlatAssets,
  addMeToo,
  removeMeToo,
};
