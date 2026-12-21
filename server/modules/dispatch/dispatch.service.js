const AppError = require('../../shared/AppError');
const { REQUEST_STATUS, RESCHEDULE_STATUSES } = require('../../shared/constants');
const Asset = require('../assets/asset.model');
const User = require('../auth/user.model');
const Building = require('../buildings/building.model');
const { notify } = require('../notifications/notification.service');
const Request = require('../requests/request.model');
const { changeStatus } = require('../requests/request.status');
const { syncCalendar } = require('./dailyTask.service');

// Member-2
// Review and dispatch work on the Request model, so this module has no model of its own.

const [PENDING, ACCEPTED, CHANGED] = RESCHEDULE_STATUSES;
const VISIT_STATUS = {
  inspection: REQUEST_STATUS.INSPECTION_SCHEDULED,
  repair: REQUEST_STATUS.REPAIR_SCHEDULED,
};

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

  if (request.preventiveDue && data.asset !== undefined && !request.asset?.equals(data.asset)) {
    throw new AppError(400, 'A preventive maintenance request must keep its scheduled asset');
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
  request.reschedule = undefined;
  request.inspectionVisit = undefined;
  request.repairVisit = undefined;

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
      status: { $in: [REQUEST_STATUS.VENDOR_REQUESTED, ...Object.values(VISIT_STATUS)] },
    }).select('+reschedule.reason').sort({ updatedAt: -1 })
  );

  const jobs = [];
  for (const request of requests) {
    const data = request.toObject();
    data.dispatchNote = dispatchNote(request);
    jobs.push(data);
  }
  return jobs;
}

async function upcomingVisits(technicianId, session = null) {
  const requests = await Request.find({ technician: technicianId, status: { $nin: CLOSED_STATUSES } })
    .select('code inspectionVisit repairVisit')
    .session(session);

  const now = new Date();
  const visits = [];
  for (const request of requests) {
    for (const kind of Object.keys(VISIT_STATUS)) {
      const visit = request[`${kind}Visit`];
      if (visit?.endAt > now) visits.push({ code: request.code, kind, at: visit.at, endAt: visit.endAt });
    }
  }
  return visits.sort((a, b) => a.at - b.at);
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

function lockTechnician(technicianId, vendorId, session) {
  return User.findOneAndUpdate(
    { _id: technicianId, vendor: vendorId, role: 'technician', isActive: true },
    { $inc: { __v: 1 } },
    { session, timestamps: false }
  );
}

async function scheduleVisit(vendor, id, kind, { at, endAt }, technicianId) {
  if (at <= new Date()) throw new AppError(400, 'Choose a future start time');
  if (endAt <= at) throw new AppError(400, 'End time must be after start time');

  const note = await Request.db.transaction(async (session) => {
    const request = await Request.findById(id).session(session);
    if (!request) throw new AppError(404, 'Request not found');
    if (!request.vendor?.equals(vendor._id)) throw new AppError(403, 'This job was not sent to you');

    const status = technicianId ? REQUEST_STATUS.VENDOR_REQUESTED : VISIT_STATUS[kind];
    if (request.status !== status) throw new AppError(409, 'This visit cannot be scheduled at this stage');

    const technician = await lockTechnician(technicianId || request.technician, vendor._id, session);
    if (!technician) throw new AppError(403, 'Choose an active technician who works for you');

    const visits = await upcomingVisits(technician._id, session);
    const clash = visits.find((visit) =>
      (visit.code !== request.code || visit.kind !== kind) && visit.at < endAt && at < visit.endAt
    );
    if (clash) throw new AppError(409, `${technician.name} is already booked for ${clash.code} at that time`);

    const visit = request[`${kind}Visit`];
    if (visit.at?.getTime() === at.getTime() && visit.endAt?.getTime() === endAt.getTime()) {
      throw new AppError(409, 'Choose a different visit time');
    }

    const action = visit.at ? 'rescheduled' : 'scheduled';
    visit.at = at;
    visit.endAt = endAt;
    visit.calendarSynced = false;
    const message = `${technician.name} · ${kind} ${action} from ${formatVisit(at)} to ${formatVisit(endAt)}`;

    if (technicianId) {
      request.technician = technician._id;
      await changeStatus(request, REQUEST_STATUS.INSPECTION_SCHEDULED, vendor._id, message);
    } else {
      const suggestion = request.reschedule;
      if (suggestion?.kind === kind && suggestion.status === PENDING) {
        suggestion.status = suggestion.wantAt.getTime() === at.getTime() ? ACCEPTED : CHANGED;
      } else {
        request.reschedule = undefined;
      }
      request.statusHistory.push({ status, by: vendor._id, note: message });
      await request.save();
    }
    return message;
  });

  const request = await populateRequest(Request.findById(id));
  syncCalendar(request.technician._id).catch(() => console.warn('Calendar sync pending for', request.code));
  await notify(request.reportedBy._id, `${request.code}: ${note}.`, id);
  await notify(request.technician._id, `${request.code}: ${note}.`, id);
  return request;
}

async function requestReschedule(resident, id, kind, { reason, wantAt }) {
  if (wantAt <= new Date()) throw new AppError(400, 'Suggest a future time');

  const request = await Request.findById(id);
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.reportedBy.equals(resident._id)) throw new AppError(403, 'You did not report this request');

  const visit = request[`${kind}Visit`];
  if (request.status !== VISIT_STATUS[kind] || !visit.at || visit.at <= new Date()) {
    throw new AppError(409, 'Only an upcoming visit can be rescheduled');
  }
  if (wantAt.getTime() === visit.at.getTime()) throw new AppError(400, 'Suggest a different start time');

  const reschedule = { kind, reason, wantAt, by: resident._id, status: PENDING };
  const updated = await Request.findOneAndUpdate(
    {
      _id: id,
      status: request.status,
      [`${kind}Visit.at`]: visit.at,
      $or: [{ 'reschedule.kind': { $ne: kind } }, { 'reschedule.status': { $ne: PENDING } }],
    },
    { $set: { reschedule } }
  );
  if (!updated) throw new AppError(409, 'The visit changed or a request is already pending');

  await notify(request.vendor, `${request.code}: the resident suggested ${formatVisit(wantAt)} for the ${kind}.`, id);
  return reschedule;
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
  lockTechnician,
  listForManager,
  approveRequest,
  rejectRequest,
  sendToVendor,
  listVendorJobs,
  listVendorTechnicians,
  scheduleVisit,
  requestReschedule,
  declineJob,
};
