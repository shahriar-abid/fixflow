import { formatDate } from '../../lib/format';

const STATUS_COLOURS = {
  Working: 'bg-success-soft text-success',
  'Needs Repair': 'bg-danger-soft text-danger',
  'Under Maintenance': 'bg-warning-soft text-warning',
  Retired: 'bg-slate-100 text-slate-600',
};

const WARRANTY_COLOURS = {
  Active: 'text-success',
  'Expiring within 30 days': 'text-warning',
  Expired: 'text-danger',
  None: 'text-ink-3',
};

export function AssetStatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLOURS[status]}`}>
      {status}
    </span>
  );
}

export function WarrantyLabel({ status }) {
  return <span className={`font-medium ${WARRANTY_COLOURS[status]}`}>{status}</span>;
}

// "Flat 5B" or "Common area"
export function placeLabel(asset) {
  return asset.flat ? `Flat ${asset.flat.no}` : 'Common area';
}

export function dateOrDash(value) {
  return value ? formatDate(value) : '-';
}

// red when the service date has passed
export function ServiceDue({ date }) {
  if (!date) return <span className="text-ink-3">-</span>;
  const overdue = new Date(date) < new Date();
  return <span className={overdue ? 'font-medium text-danger' : ''}>{formatDate(date)}{overdue ? ' (overdue)' : ''}</span>;
}
