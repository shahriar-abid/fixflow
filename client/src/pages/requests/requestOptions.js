import { Building2, Droplet, Ellipsis, Refrigerator, Wind, Zap } from 'lucide-react';
import { CATEGORIES, URGENCY } from '../../constants';

// labels, icons and colours for the values in src/constants

const CATEGORY_INFO = {
  plumbing: { label: 'Plumbing', icon: Droplet },
  electrical: { label: 'Electrical', icon: Zap },
  hvac: { label: 'HVAC', icon: Wind },
  appliance: { label: 'Appliance', icon: Refrigerator },
  structural: { label: 'Structural', icon: Building2 },
  other: { label: 'Other', icon: Ellipsis },
};

const URGENCY_INFO = {
  low: { label: 'Low', hint: 'Can wait a week', dot: 'bg-slate-400' },
  medium: { label: 'Medium', hint: 'Within 2-3 days', dot: 'bg-orange-400' },
  high: { label: 'High', hint: 'Within 24 hours', dot: 'bg-orange-600' },
  emergency: { label: 'Emergency', hint: 'Safety risk, now', dot: 'bg-danger' },
};

// [{ value, label, icon }] in the constants' order
export const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, ...CATEGORY_INFO[value] }));
export const URGENCY_OPTIONS = URGENCY.map((value) => ({ value, ...URGENCY_INFO[value] }));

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
