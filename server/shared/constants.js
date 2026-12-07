// client/src/constants/index.js has the same values - change both together

const ROLES = ['admin', 'manager', 'resident', 'owner', 'vendor', 'technician'];

const REQUEST_STATUS = {
  SUBMITTED: 'Submitted',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  APPROVED: 'Approved',
  VENDOR_REQUESTED: 'Vendor Requested',
  INSPECTION_SCHEDULED: 'Inspection Scheduled',
  QUOTE_PENDING: 'Quote Pending',
  REPAIR_SCHEDULED: 'Repair Scheduled',
  IN_PROGRESS: 'In Progress',
  PENDING_VERIFICATION: 'Pending Verification',
  COMPLETED: 'Completed',
  REOPENED: 'Reopened',
};

const CATEGORIES = ['Plumbing', 'Electrical', 'HVAC', 'Appliance', 'Lift', 'Structural', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Emergency'];
const COMMON_AREAS = ['Lift', 'Generator', 'Stairs', 'Roof', 'Lobby', 'Parking', 'Gate', 'Water tank', 'Other'];

const ASSET_TYPES = ['AC', 'Lift', 'Generator', 'Pump', 'Fire safety', 'CCTV', 'Water heater', 'Appliance', 'Other'];
const ASSET_STATUSES = ['Working', 'Needs Repair', 'Under Maintenance', 'Retired'];
const QUOTE_STATUSES = ['Pending', 'Countered', 'Accepted', 'Rejected'];

module.exports = {
  ROLES,
  REQUEST_STATUS,
  CATEGORIES,
  PRIORITIES,
  COMMON_AREAS,
  ASSET_TYPES,
  ASSET_STATUSES,
  QUOTE_STATUSES,
};
