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

// a request is about the reporter's flat or a common area of the building
const REQUEST_SCOPES = ['flat', 'common'];
// who negotiates the quote: the person who pays, or the manager
const HANDLERS = ['payer', 'manager'];
// who pays for the repair
const BILL_TO = ['occupant', 'owner', 'fund'];
// a resident's request to move a visit
const RESCHEDULE_STATUSES = ['Pending', 'Accepted', 'Changed'];

const ASSET_TYPES = ['AC', 'Lift', 'Generator', 'Pump', 'Fire safety', 'CCTV', 'Water heater', 'Appliance', 'Other'];
const ASSET_STATUSES = ['Working', 'Needs Repair', 'Under Maintenance', 'Retired'];
// the move-in check of a flat
const MOVE_IN_CONDITIONS = ['Working', 'Not working', 'Missing'];
const NEW_ITEM_STATUSES = ['Pending', 'Approved', 'Rejected'];
const COMPLAINT_STATUSES = ['Open', 'Manager replied', 'Added to next meeting', 'Resolved'];
const STOCK_ACTIONS = ['Receive', 'Consume', 'Adjust'];
const QUOTE_STATUSES = ['Pending', 'Countered', 'Accepted', 'Rejected'];

// days after completion that a resident can still reopen a repair
const REOPEN_DAYS = 7;

// roles with their own page for a request; only they can connect Telegram
const TELEGRAM_ROLES = ['resident', 'manager', 'vendor', 'technician'];

// limits: photos per upload, size of one photo, text lengths, password length
const MAX_PHOTOS = 5;
const MAX_PHOTO_MB = 5;
const MAX_TITLE = 120;
const MAX_DESCRIPTION = 1000;
const MIN_PASSWORD = 8;

// an asset shows as expiring when its warranty ends within this many days
const EXPIRING_DAYS = 30;

module.exports = {
  ROLES,
  REQUEST_STATUS,
  CATEGORIES,
  PRIORITIES,
  COMMON_AREAS,
  REQUEST_SCOPES,
  HANDLERS,
  BILL_TO,
  RESCHEDULE_STATUSES,
  ASSET_TYPES,
  ASSET_STATUSES,
  MOVE_IN_CONDITIONS,
  NEW_ITEM_STATUSES,
  COMPLAINT_STATUSES,
  STOCK_ACTIONS,
  QUOTE_STATUSES,
  REOPEN_DAYS,
  TELEGRAM_ROLES,
  MAX_PHOTOS,
  MAX_PHOTO_MB,
  MAX_TITLE,
  MAX_DESCRIPTION,
  MIN_PASSWORD,
  EXPIRING_DAYS,
};
