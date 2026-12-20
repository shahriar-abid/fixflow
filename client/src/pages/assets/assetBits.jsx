import Badge from '../../components/Badge';
import { EXPIRING_DAYS } from '../../constants';
import { ASSET_COLOURS } from '../../constants/statusColours';
import { formatDate } from '../../lib/format';

const WARRANTY_COLOURS = {
  Active: 'text-success',
  [`Expiring within ${EXPIRING_DAYS} days`]: 'text-warning',
  Expired: 'text-danger',
  None: 'text-ink-3',
};

export function AssetStatusBadge({ status }) {
  return <Badge colour={ASSET_COLOURS[status]}>{status}</Badge>;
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
