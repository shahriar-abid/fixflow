import { ArrowUpDown, Building2, Droplet, Ellipsis, Refrigerator, Wind, Zap } from 'lucide-react';
import { CATEGORIES, PRIORITIES } from '../../constants';

// labels, icons and colours for the values in src/constants

const CATEGORY_ICON = {
  Plumbing: Droplet,
  Electrical: Zap,
  HVAC: Wind,
  Appliance: Refrigerator,
  Lift: ArrowUpDown,
  Structural: Building2,
  Other: Ellipsis,
};

const PRIORITY_INFO = {
  Low: { hint: 'Can wait a week', dot: 'bg-slate-400' },
  Medium: { hint: 'Within 2-3 days', dot: 'bg-orange-400' },
  High: { hint: 'Within 24 hours', dot: 'bg-orange-600' },
  Emergency: { hint: 'Safety risk, now', dot: 'bg-danger' },
};

// a category without an icon gets the three dots
export const categoryIcon = (value) => CATEGORY_ICON[value] || Ellipsis;
export const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, icon: categoryIcon(value) }));
export const PRIORITY_OPTIONS = PRIORITIES.map((value) => ({ value, ...PRIORITY_INFO[value] }));

export const priorityDot = (value) => (PRIORITY_INFO[value] ? PRIORITY_INFO[value].dot : 'bg-slate-400');

export const SCOPE_OPTIONS = [
  { value: 'flat', label: 'In my flat' },
  { value: 'common', label: 'Common area' },
];

// who negotiates the quote for an in-flat repair
export const HANDLER_OPTIONS = [
  { value: 'manager', label: 'Let the manager handle it', hint: 'The manager deals with the vendor and the quote' },
  { value: 'payer', label: "I'll handle it", hint: 'You accept, reject or counter the quote yourself' },
];

export const handlerLabel = (value) => (value === 'payer' ? 'The resident' : 'The manager');

// "Flat 5B"  or  "Common area: Lift, floor 4"
export function placeLabel(request) {
  if (request.scope === 'common') {
    return request.floor ? `Common area: ${request.area}, floor ${request.floor}` : `Common area: ${request.area}`;
  }
  return `Flat ${request.flat.no}`;
}

// "Other" lets the resident type a reason
export const CANCEL_REASONS = [
  'Problem fixed itself',
  'Submitted by mistake',
  'Duplicate request',
  'I arranged the repair myself',
  'Other',
];
