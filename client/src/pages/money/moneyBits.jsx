import Badge from '../../components/Badge';
import { MONEY_COLOURS } from '../../constants/statusColours';
import { taka } from '../quotes/quoteBits';

const LABELS = { Added: 'On next monthly bill', Billed: 'In monthly bill' };

export function MoneyStatus({ status }) {
  return <Badge colour={MONEY_COLOURS[status]}>{LABELS[status] || status}</Badge>;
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
        <span className="mono text-sm font-medium">{amount < 0 ? '−' : ''}{taka(Math.abs(amount))}</span>
        {status && <MoneyStatus status={status} />}
        {children}
      </div>
    </li>
  );
}

// a big number with a label above it
export function Figure({ label, value, hint }) {
  return (
    <div className="box p-6">
      <p className="text-sm text-ink-3">{label}</p>
      <p className="mono mt-1 text-2xl font-medium">{value}</p>
      {hint && <p className="mt-1 text-sm text-ink-3">{hint}</p>}
    </div>
  );
}
