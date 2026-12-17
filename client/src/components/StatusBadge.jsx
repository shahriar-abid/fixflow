import { REQUEST_STATUS as S } from '../constants';

const GREY = 'bg-muted text-ink-2';
const BLUE = 'bg-blue-50 text-blue-700';
const AMBER = 'bg-warning-soft text-warning';
const TEAL = 'bg-teal-50 text-teal-700';
const GREEN = 'bg-success-soft text-success';
const RED = 'bg-danger-soft text-danger';

// status colours are decided only here
const COLOURS = {
  [S.SUBMITTED]: BLUE,
  [S.REJECTED]: RED,
  [S.CANCELLED]: GREY,
  [S.APPROVED]: BLUE,
  [S.VENDOR_REQUESTED]: AMBER,
  [S.INSPECTION_SCHEDULED]: AMBER,
  [S.QUOTE_PENDING]: AMBER,
  [S.REPAIR_SCHEDULED]: TEAL,
  [S.IN_PROGRESS]: TEAL,
  [S.PENDING_VERIFICATION]: TEAL,
  [S.COMPLETED]: GREEN,
  [S.REOPENED]: RED,
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${COLOURS[status] || GREY}`}>
      {status}
    </span>
  );
}
