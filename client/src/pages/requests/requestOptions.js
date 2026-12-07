import { ArrowUpDown, Building2, Droplet, Ellipsis, Refrigerator, Wind, Zap } from 'lucide-react';
import { CATEGORIES, PRIORITIES } from '../../constants';

// labels, icons and colours for the values in src/constants

const CATEGORY_INFO = {
  Plumbing: { label: 'Plumbing', icon: Droplet },
  Electrical: { label: 'Electrical', icon: Zap },
  HVAC: { label: 'HVAC', icon: Wind },
  Appliance: { label: 'Appliance', icon: Refrigerator },
  Lift: { label: 'Lift', icon: ArrowUpDown },
  Structural: { label: 'Structural', icon: Building2 },
  Other: { label: 'Other', icon: Ellipsis },
};

const URGENCY_INFO = {
  Low: { label: 'Low', hint: 'Can wait a week', dot: 'bg-slate-400' },
  Medium: { label: 'Medium', hint: 'Within 2-3 days', dot: 'bg-orange-400' },
  High: { label: 'High', hint: 'Within 24 hours', dot: 'bg-orange-600' },
  Emergency: { label: 'Emergency', hint: 'Safety risk, now', dot: 'bg-danger' },
};

// [{ value, label, icon }] in the constants' order
export const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, ...CATEGORY_INFO[value] }));
export const URGENCY_OPTIONS = PRIORITIES.map((value) => ({ value, ...URGENCY_INFO[value] }));

export const categoryLabel = (value) => CATEGORY_INFO[value]?.label || value;
export const categoryIcon = (value) => CATEGORY_INFO[value]?.icon || Ellipsis;
export const urgencyInfo = (value) => URGENCY_INFO[value] || { label: value, dot: 'bg-slate-400' };

// "Other" lets the resident type a reason
export const CANCEL_REASONS = [
  'Problem fixed itself',
  'Submitted by mistake',
  'Duplicate request',
  'I arranged the repair myself',
  'Other',
];
