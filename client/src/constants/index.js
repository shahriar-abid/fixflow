// same values as server/shared/constants.js - change both together

// the name shown in the top bar and on the login page
export const APP_NAME = 'FixFlow';
export const COMPANY_NAME = 'Shapla Properties Ltd.';

export const ROLES = ['admin', 'manager', 'resident', 'owner', 'vendor', 'technician'];

export const REQUEST_STATUS = {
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

export const CATEGORIES = ['Plumbing', 'Electrical', 'HVAC', 'Appliance', 'Lift', 'Structural', 'Other'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Emergency'];
export const COMMON_AREAS = ['Lift', 'Generator', 'Stairs', 'Roof', 'Lobby', 'Parking', 'Gate', 'Water tank', 'Other'];

// a request is about the reporter's flat or a common area of the building
export const REQUEST_SCOPES = ['flat', 'common'];
// who negotiates the quote: the person who pays, or the manager
export const HANDLERS = ['payer', 'manager'];
// who pays for the repair
export const BILL_TO = ['occupant', 'owner', 'fund'];
// a resident's request to move a visit
export const RESCHEDULE_STATUSES = ['Pending', 'Accepted', 'Changed'];

export const ASSET_TYPES = ['AC', 'Lift', 'Generator', 'Pump', 'Fire safety', 'CCTV', 'Water heater', 'Appliance', 'Other'];
export const ASSET_STATUSES = ['Working', 'Needs Repair', 'Under Maintenance', 'Retired'];
// the move-in check of a flat
export const MOVE_IN_CONDITIONS = ['Working', 'Not working', 'Missing'];
export const NEW_ITEM_STATUSES = ['Pending', 'Approved', 'Rejected'];
export const STOCK_ACTIONS = ['Receive', 'Consume', 'Adjust'];
export const QUOTE_STATUSES = ['Pending', 'Countered', 'Accepted', 'Rejected'];

// days after completion that a resident can still reopen a repair
export const REOPEN_DAYS = 7;

// roles with their own page for a request; only they can connect Telegram
export const TELEGRAM_ROLES = ['resident', 'manager', 'vendor', 'technician'];

// limits: photos per upload, size of one photo, text lengths, password length
export const MAX_PHOTOS = 5;
export const MAX_PHOTO_MB = 5;
export const MAX_TITLE = 120;
export const MAX_DESCRIPTION = 1000;
export const MIN_PASSWORD = 8;

// an asset shows as expiring when its warranty ends within this many days
export const EXPIRING_DAYS = 30;

// where each role lands after login
export const HOME_PATH = {
  admin: '/admin',
  manager: '/manager',
  resident: '/resident',
  owner: '/owner',
  vendor: '/vendor',
  technician: '/technician',
};
