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

module.exports = {
  listForManager,
};
