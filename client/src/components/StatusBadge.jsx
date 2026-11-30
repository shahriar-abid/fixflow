import { REQUEST_STATUS as S } from '../constants';

// The ONLY place that decides a status colour, so it looks the same everywhere.
// <StatusBadge status={request.status} />
const COLOURS = {
  [S.SUBMITTED]: 'bg-primary-soft text-primary',
  [S.UNDER_REVIEW]: 'bg-indigo-50 text-indigo-600',
  [S.ASSIGNED]: 'bg-purple-50 text-purple-700',
  [S.SCHEDULED]: 'bg-orange-50 text-orange-700',
  [S.IN_PROGRESS]: 'bg-warning-soft text-warning',
  [S.PENDING_VERIFICATION]: 'bg-teal-50 text-teal-700',
  [S.COMPLETED]: 'bg-success-soft text-success',
  [S.REOPENED]: 'bg-danger-soft text-danger',
  [S.CANCELLED]: 'bg-slate-100 text-slate-600',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${COLOURS[status] || 'bg-slate-100 text-slate-600'}`}>
      {status}
    </span>
  );
}
