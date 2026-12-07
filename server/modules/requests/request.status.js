// The only place a request's status changes: blocks illegal moves
// and writes statusHistory.

const AppError = require('../../shared/AppError');
const { REQUEST_STATUS: S } = require('../../shared/constants');

// current status -> statuses it may move to
const ALLOWED = {
  [S.SUBMITTED]: [S.APPROVED, S.REJECTED, S.CANCELLED],
  [S.REJECTED]: [S.SUBMITTED], // edited and resent
  [S.CANCELLED]: [],
  [S.APPROVED]: [S.VENDOR_REQUESTED],
  [S.VENDOR_REQUESTED]: [S.INSPECTION_SCHEDULED, S.APPROVED], // back to Approved: pick another vendor
  [S.INSPECTION_SCHEDULED]: [S.QUOTE_PENDING],
  [S.QUOTE_PENDING]: [S.REPAIR_SCHEDULED, S.APPROVED], // back to Approved: quote rejected
  [S.REPAIR_SCHEDULED]: [S.IN_PROGRESS],
  [S.IN_PROGRESS]: [S.PENDING_VERIFICATION],
  [S.PENDING_VERIFICATION]: [S.COMPLETED, S.REOPENED],
  [S.COMPLETED]: [S.REOPENED],
  [S.REOPENED]: [S.APPROVED], // back to the manager
};

function canMove(from, to) {
  return ALLOWED[from].includes(to);
}

async function changeStatus(request, newStatus, userId, note = '') {
  if (!canMove(request.status, newStatus)) {
    throw new AppError(409, `Cannot move a request from ${request.status} to ${newStatus}`);
  }
  request.status = newStatus;
  request.statusHistory.push({ status: newStatus, by: userId, note, at: new Date() });
  return request.save();
}

module.exports = { changeStatus, canMove, ALLOWED };
