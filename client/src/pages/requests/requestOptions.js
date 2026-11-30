import { Building2, Droplet, Ellipsis, Refrigerator, Wind, Zap } from 'lucide-react';
import { CATEGORIES, URGENCY } from '../../constants';

// How categories and urgency levels are SHOWN on the request pages.
// The allowed values themselves come from src/constants (same as the server).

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

// [{ value: 'plumbing', label: 'Plumbing', icon: Droplet }, ...] in the constants' order
export const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, ...CATEGORY_INFO[value] }));
export const URGENCY_OPTIONS = URGENCY.map((value) => ({ value, ...URGENCY_INFO[value] }));

export const categoryLabel = (value) => CATEGORY_INFO[value]?.label || value;
export const categoryIcon = (value) => CATEGORY_INFO[value]?.icon || Ellipsis;
export const urgencyInfo = (value) => URGENCY_INFO[value] || { label: value, dot: 'bg-slate-400' };

// Reasons offered in the cancel pop-up ("Other" lets the resident type one)
export const CANCEL_REASONS = [
  'Problem fixed itself',
  'Submitted by mistake',
  'Duplicate request',
  'I arranged the repair myself',
  'Other',
];
