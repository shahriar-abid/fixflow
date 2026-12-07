const AppError = require('../../shared/AppError');
const { REQUEST_STATUS } = require('../../shared/constants');
const Asset = require('../assets/asset.model');
const User = require('../auth/user.model');
const Building = require('../buildings/building.model');
const { notify } = require('../notifications/notification.service');
const Request = require('../requests/request.model');
const { changeStatus } = require('../requests/request.status');

// Member-2
// Review and dispatch work on the Request model, so this module has no model of its own.

// two visits of one technician closer than this are a clash
const VISIT_MINUTES = 60;
// a visit on a request in one of these no longer takes the technician's time
const CLOSED_STATUSES = [REQUEST_STATUS.CANCELLED, REQUEST_STATUS.REJECTED, REQUEST_STATUS.COMPLETED];

// "9 Dec 2026, 10:00 am" in Dhaka time, wherever the server runs
function formatVisit(date) {
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Dhaka',
  });
}

function populateRequest(query) {
  return query
    .populate('building', 'name')
    .populate('flat', 'no floor')
    .populate('reportedBy', 'name phone')
    .populate('vendor', 'name')
    .populate('technician', 'name');
}

// 404 if missing, 403 if it is in another manager's building
async function findBuildingRequest(manager, id) {
  const request = await Request.findById(id);
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.building.equals(manager.building)) {
    throw new AppError(403, 'This request is not in your building');
  }
  return request;
}

// manager: review

// the manager's requests in one status, oldest first so nothing waits forever
function listForManager(manager, status) {
  return populateRequest(Request.find({ building: manager.building, status }).sort({ createdAt: 1 }));
}

async function approveRequest(manager, id, data) {
  const request = await findBuildingRequest(manager, id);
  if (request.status !== REQUEST_STATUS.SUBMITTED) {
    throw new AppError(409, `Only a ${REQUEST_STATUS.SUBMITTED} request can be approved`);
  }

  let note = `Priority kept at ${request.priority}`;
  if (data.priority !== request.priority) {
    note = `Priority changed from ${request.priority} to ${data.priority}`;
    request.priority = data.priority;
  }

  // who pays: a common-area repair is always paid from the building fund
  if (request.scope === 'common') {
    request.billTo = 'fund';
  } else {
    if (data.billTo !== 'occupant' && data.billTo !== 'owner') {
      throw new AppError(400, 'Validation failed', [{ field: 'billTo', message: 'Choose the occupant or the owner' }]);
    }
    request.billTo = data.billTo;
  }

  if (data.asset) {
    const asset = await Asset.findById(data.asset);
    if (!asset) throw new AppError(404, 'Asset not found');
    if (!asset.building.equals(request.building)) throw new AppError(403, 'This asset is not in your building');
    request.asset = asset._id;
  }

  // changeStatus saves the request with the changes above
  await changeStatus(request, REQUEST_STATUS.APPROVED, manager._id, note);
  await notify(request.reportedBy, `${request.code}: your request was approved.`, request._id);

  return populateRequest(Request.findById(request._id));
}

async function rejectRequest(manager, id, reason) {
  const request = await findBuildingRequest(manager, id);
  if (request.status !== REQUEST_STATUS.SUBMITTED) {
    throw new AppError(409, `Only a ${REQUEST_STATUS.SUBMITTED} request can be rejected`);
  }

  request.rejectReason = reason;
  await changeStatus(request, REQUEST_STATUS.REJECTED, manager._id, reason);
  await notify(request.reportedBy, `${request.code}: your request was rejected. Reason: ${reason}`, request._id);

  return populateRequest(Request.findById(request._id));
}

// manager: dispatch

async function sendToVendor(manager, id, data) {
  const request = await findBuildingRequest(manager, id);
  if (request.status !== REQUEST_STATUS.APPROVED) {
    throw new AppError(409, `Only an ${REQUEST_STATUS.APPROVED} request can be sent to a vendor`);
  }

  const vendor = await User.findById(data.vendor);
  if (!vendor || vendor.role !== 'vendor' || !vendor.isActive) throw new AppError(404, 'Vendor not found');
  // "Other" has no matching service, so any vendor may take it
  if (request.category !== 'Other' && !vendor.services.includes(request.category)) {
    throw new AppError(409, `${vendor.name} does not offer ${request.category}`);
  }

  request.vendor = vendor._id;
  request.technician = null;

  let note = `Sent to ${vendor.name}`;
  if (data.note) note = `${note}; ${data.note}`;
  await changeStatus(request, REQUEST_STATUS.VENDOR_REQUESTED, manager._id, note);

  const building = await Building.findById(request.building);
  await notify(vendor._id, `Job ${request.code} sent to you by ${building.name}.`, request._id);

  return populateRequest(Request.findById(request._id));
}

// vendor: jobs

// the manager's note is the text of the last "Vendor Requested" history row
function dispatchNote(request) {
  let note = '';
  for (const row of request.statusHistory) {
    if (row.status === REQUEST_STATUS.VENDOR_REQUESTED) note = row.note;
  }
  return note;
}

// jobs sent to this vendor: new ones to assign, and the ones already assigned
async function listVendorJobs(vendor) {
  const requests = await populateRequest(
    Request.find({
      vendor: vendor._id,
      status: { $in: [REQUEST_STATUS.VENDOR_REQUESTED, REQUEST_STATUS.INSPECTION_SCHEDULED] },
    }).sort({ updatedAt: -1 })
  );

  const jobs = [];
  for (const request of requests) {
    const data = request.toObject();
    data.dispatchNote = dispatchNote(request);
    jobs.push(data);
  }
  return jobs;
}

// a technician's booked visits that are still to come
async function upcomingVisits(technicianId) {
  const requests = await Request.find({ technician: technicianId, status: { $nin: CLOSED_STATUSES } }).select('code inspectionVisit repairVisit');

  const now = new Date();
  const visits = [];
  for (const request of requests) {
    if (request.inspectionVisit && request.inspectionVisit.at > now) {
      visits.push({ code: request.code, kind: 'Inspection', at: request.inspectionVisit.at });
    }
    if (request.repairVisit && request.repairVisit.at > now) {
      visits.push({ code: request.code, kind: 'Repair', at: request.repairVisit.at });
    }
  }
  return visits;
}

// the vendor's technicians with skills and booked visits, to pick someone free
async function listVendorTechnicians(vendor) {
  const technicians = await User.find({ role: 'technician', vendor: vendor._id, isActive: true }).sort('name');

  const list = [];
  for (const technician of technicians) {
    list.push({
      _id: technician._id,
      name: technician.name,
      skills: technician.skills,
      visits: await upcomingVisits(technician._id),
    });
  }
  return list;
}

// the other request whose visit clashes with this time, or null
async function findClash(technicianId, at, exceptRequestId) {
  const windowMs = VISIT_MINUTES * 60 * 1000;
  const from = new Date(at.getTime() - windowMs);
  const to = new Date(at.getTime() + windowMs);

  // a clash is a visit less than VISIT_MINUTES before or after the new one
  return Request.findOne({
    _id: { $ne: exceptRequestId },
    technician: technicianId,
    status: { $nin: CLOSED_STATUSES },
    $or: [
      { 'inspectionVisit.at': { $gt: from, $lt: to } },
      { 'repairVisit.at': { $gt: from, $lt: to } },
    ],
  });
}

async function assignTechnician(vendor, id, data) {
  const request = await Request.findById(id);
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.vendor || !request.vendor.equals(vendor._id)) {
    throw new AppError(403, 'This job was not sent to you');
  }
  if (request.status !== REQUEST_STATUS.VENDOR_REQUESTED) {
    throw new AppError(409, `A technician can be assigned only while the request is ${REQUEST_STATUS.VENDOR_REQUESTED}`);
  }

  const technician = await User.findById(data.technician);
  if (!technician || technician.role !== 'technician' || !technician.isActive) {
    throw new AppError(404, 'Technician not found');
  }
  if (!technician.vendor.equals(vendor._id)) throw new AppError(403, 'This technician does not work for you');

  const at = data.at;
  if (at <= new Date()) {
    throw new AppError(400, 'Validation failed', [{ field: 'at', message: 'The inspection must be in the future' }]);
  }

  const clash = await findClash(technician._id, at, request._id);
  if (clash) {
    throw new AppError(409, `${technician.name} already has a visit for ${clash.code} around that time`);
  }

  request.technician = technician._id;
  request.inspectionVisit = { at };
  const when = formatVisit(at);
  await changeStatus(request, REQUEST_STATUS.INSPECTION_SCHEDULED, vendor._id, `${technician.name}, ${when}`);

  await notify(request.reportedBy, `${request.code}: ${technician.name} from ${vendor.name} will inspect on ${when}.`, request._id);
  await notify(technician._id, `${request.code}: inspection visit on ${when}.`, request._id);

  return populateRequest(Request.findById(request._id));
}

// the vendor hands the job back: the manager picks another vendor
async function declineJob(vendor, id, reason) {
  const request = await Request.findById(id);
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.vendor || !request.vendor.equals(vendor._id)) {
    throw new AppError(403, 'This job was not sent to you');
  }
  if (request.status !== REQUEST_STATUS.VENDOR_REQUESTED) {
    throw new AppError(409, `A job can be declined only while the request is ${REQUEST_STATUS.VENDOR_REQUESTED}`);
  }

  // changeStatus saves this with the new status
  request.vendor = null;
  await changeStatus(request, REQUEST_STATUS.APPROVED, vendor._id, `Declined by ${vendor.name}: ${reason}`);

  const building = await Building.findById(request.building);
  if (building.manager) {
    await notify(building.manager, `${request.code}: ${vendor.name} declined the job. Reason: ${reason}`, request._id);
  }

  return populateRequest(Request.findById(request._id));
}

module.exports = {
  listForManager,
  approveRequest,
  rejectRequest,
  sendToVendor,
  listVendorJobs,
  listVendorTechnicians,
  assignTechnician,
  declineJob,
};
