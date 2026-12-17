import { taka } from '../quotes/quoteBits';

const COLOURS = {
  Unpaid: 'bg-danger-soft text-danger',
  Added: 'bg-warning-soft text-warning',
  Billed: 'bg-warning-soft text-warning',
  Paid: 'bg-success-soft text-success',
  Pending: 'bg-warning-soft text-warning',
  Disbursed: 'bg-success-soft text-success',
  Declined: 'bg-muted text-ink-2',
};

const LABELS = { Added: 'On next monthly bill', Billed: 'In monthly bill' };

export function MoneyStatus({ status }) {
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${COLOURS[status]}`}>{LABELS[status] || status}</span>;
}

// "2026-12" -> "December 2026"
export function monthName(month) {
  return new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

// one line of a money list: title, grey lines under it, amount, badge and buttons
export function MoneyRow({ title, meta, amount, status, children }) {
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="break-words font-semibold">{title}</p>
        {meta && <p className="mt-0.5 break-words text-sm text-ink-3">{meta}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <span className="font-semibold">{amount < 0 ? '−' : ''}{taka(Math.abs(amount))}</span>
        {status && <MoneyStatus status={status} />}
        {children}
      </div>
    </li>
  );
}

// a big number with a label above it
export function Figure({ label, value, hint }) {
  return (
    <div className="rounded-xl bg-surface p-6">
      <p className="text-sm text-ink-3">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-sm text-ink-3">{hint}</p>}
    </div>
  );
}
