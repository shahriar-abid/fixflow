// One source of truth for fixed values.
// client/src/constants/index.js holds the same values - change both together.

const ROLES = ['resident', 'manager', 'technician', 'admin'];

const REQUEST_STATUS = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  ASSIGNED: 'Assigned',
  SCHEDULED: 'Scheduled',
  IN_PROGRESS: 'In Progress',
  PENDING_VERIFICATION: 'Pending Verification',
  COMPLETED: 'Completed',
  REOPENED: 'Reopened',
  CANCELLED: 'Cancelled',
};

const CATEGORIES = ['plumbing', 'electrical', 'hvac', 'appliance', 'structural', 'other'];
const URGENCY = ['low', 'medium', 'high', 'emergency'];
const PRIORITY = ['low', 'medium', 'high', 'critical'];
const SKILLS = CATEGORIES.filter((c) => c !== 'other');

module.exports = { ROLES, REQUEST_STATUS, CATEGORIES, URGENCY, PRIORITY, SKILLS };
