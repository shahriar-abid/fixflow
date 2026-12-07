import { REQUEST_STATUS as S } from '../constants';

const GREY = 'bg-slate-100 text-slate-600';

// status colours are decided only here
const COLOURS = {
  [S.SUBMITTED]: 'bg-primary-soft text-primary',
  [S.REJECTED]: 'bg-danger-soft text-danger',
  [S.CANCELLED]: GREY,
  [S.APPROVED]: 'bg-primary-soft text-primary',
  [S.VENDOR_REQUESTED]: 'bg-warning-soft text-warning',
  [S.INSPECTION_SCHEDULED]: 'bg-warning-soft text-warning',
  [S.QUOTE_PENDING]: 'bg-warning-soft text-warning',
  [S.REPAIR_SCHEDULED]: 'bg-teal-50 text-teal-700',
  [S.IN_PROGRESS]: 'bg-teal-50 text-teal-700',
  [S.PENDING_VERIFICATION]: 'bg-teal-50 text-teal-700',
  [S.COMPLETED]: 'bg-success-soft text-success',
  [S.REOPENED]: 'bg-danger-soft text-danger',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${COLOURS[status] || GREY}`}>
      {status}
    </span>
  );
}
