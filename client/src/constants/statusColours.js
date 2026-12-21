import { REQUEST_STATUS as S } from './index';

// the colours themselves are in src/index.css
const GREY = 'bg-muted text-ink-2';
const BLUE = 'bg-info-soft text-info';
const AMBER = 'bg-warning-soft text-warning';
const TEAL = 'bg-progress-soft text-progress';
const GREEN = 'bg-success-soft text-success';
const RED = 'bg-danger-soft text-danger';

export const REQUEST_COLOURS = {
  [S.SUBMITTED]: BLUE,
  [S.REJECTED]: RED,
  [S.CANCELLED]: GREY,
  [S.APPROVED]: BLUE,
  [S.VENDOR_REQUESTED]: AMBER,
  [S.INSPECTION_SCHEDULED]: AMBER,
  [S.QUOTE_PENDING]: AMBER,
  [S.REPAIR_SCHEDULED]: TEAL,
  [S.IN_PROGRESS]: TEAL,
  [S.PENDING_VERIFICATION]: TEAL,
  [S.COMPLETED]: GREEN,
  [S.REOPENED]: RED,
};

export const ASSET_COLOURS = {
  Working: GREEN,
  'Needs Repair': RED,
  'Under Maintenance': AMBER,
  Retired: GREY,
};

export const STOCK_COLOURS = {
  'In Stock': GREEN,
  'Low Stock': AMBER,
  'Out of Stock': RED,
};

export const QUOTE_COLOURS = {
  Pending: AMBER,
  Countered: BLUE,
  Accepted: GREEN,
  Rejected: RED,
};

export const EXTRA_COST_COLOURS = {
  Pending: AMBER,
  Approved: GREEN,
  Rejected: RED,
};

// bills and withdrawals
export const MONEY_COLOURS = {
  Unpaid: RED,
  Added: AMBER,
  Billed: AMBER,
  Paid: GREEN,
  Pending: AMBER,
  Disbursed: GREEN,
  Declined: GREY,
};

export const COMPLAINT_COLOURS = {
  Open: RED,
  'Manager replied': AMBER,
  'Added to next meeting': GREY,
  Resolved: GREEN,
};

// the move-in check: condition of an appliance, and the answer to a new item
export const MOVE_IN_COLOURS = {
  Working: GREEN,
  'Not working': RED,
  Missing: AMBER,
  Pending: AMBER,
  Approved: GREEN,
  Rejected: GREY,
};

export const INSPECTION_COLOURS = {
  Unassigned: AMBER,
  Assigned: BLUE,
  Reported: TEAL,
  Reviewed: GREEN,
};
