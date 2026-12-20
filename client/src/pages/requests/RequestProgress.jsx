import { Check } from 'lucide-react';
import { REQUEST_STATUS as S } from '../../constants';

// the five stages a resident cares about, and the statuses inside each one
const STAGES = [
  { label: 'Submitted', statuses: [S.SUBMITTED] },
  { label: 'Approved', statuses: [S.APPROVED, S.REOPENED] },
  { label: 'With vendor', statuses: [S.VENDOR_REQUESTED, S.INSPECTION_SCHEDULED, S.QUOTE_PENDING] },
  { label: 'Repair', statuses: [S.REPAIR_SCHEDULED, S.IN_PROGRESS] },
  { label: 'Done', statuses: [S.PENDING_VERIFICATION, S.COMPLETED] },
];

// a row of steps: done ones are black with a tick, the current one is outlined
export default function RequestProgress({ status }) {
  const current = STAGES.findIndex((stage) => stage.statuses.includes(status));
  // rejected and cancelled requests are not on this path
  if (current === -1) return null;

  return (
    <ol className="grid grid-cols-5 gap-2">
      {STAGES.map((stage, index) => {
        const done = index < current || status === S.COMPLETED;
        const active = index === current && !done;
        return (
          <li key={stage.label}>
            <div className={`h-1.5 rounded-full ${done || active ? 'bg-primary' : 'bg-muted'}`} />
            <p className={`mt-2 flex items-center gap-1 text-xs sm:text-sm ${done || active ? 'font-semibold text-ink' : 'text-ink-3'}`}>
              {done && <Check className="hidden size-3.5 sm:block" />}
              {stage.label}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
