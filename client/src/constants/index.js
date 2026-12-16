// Same values as server/shared/constants.js - change both together.

export const ROLES = ['resident', 'manager', 'technician', 'admin'];

export const REQUEST_STATUS = {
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

export const CATEGORIES = ['plumbing', 'electrical', 'hvac', 'appliance', 'structural', 'other'];
export const URGENCY = ['low', 'medium', 'high', 'emergency'];
export const PRIORITY = ['low', 'medium', 'high', 'critical'];
export const SKILLS = CATEGORIES.filter((c) => c !== 'other');

// Where each role lands after login
export const HOME_PATH = {
  resident: '/resident',
  manager: '/manager',
  technician: '/technician',
  admin: '/admin',
};
