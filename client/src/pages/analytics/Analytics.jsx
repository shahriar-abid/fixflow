import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Download } from 'lucide-react';

import { getAnalytics } from '../../api/analytics';
import { formatDate } from '../../lib/format';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import { Figure } from '../money/moneyBits';
import { taka } from '../quotes/quoteBits';
import { analyticsToCsv, downloadCsv } from './analyticsCsv';

// today as "2026-12-15", the format of a date box
function todayText() {
  return new Date().toLocaleDateString('en-CA');
}

// a simple horizontal bar: its width is value / max of the row's box
function Bar({ value, max, className = 'bg-primary' }) {
  const width = max > 0 ? Math.max((value / max) * 100, value > 0 ? 2 : 0) : 0;
  return (
    <div className="h-3 w-full rounded-full bg-page">
      <div className={`h-3 rounded-full ${className}`} style={{ width: `${width}%` }} />
    </div>
  );
}

// Member-4: the manager's analytics dashboard
export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // the date boxes, and the range the data on screen was loaded for
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [range, setRange] = useState({ from: '', to: '' });
  const [working, setWorking] = useState(false);

  function load(newRange) {
    setWorking(true);
    return getAnalytics(newRange)
      .then((res) => {
        setData(res.data);
        setRange(newRange);
      })
      .catch((err) => {
        if (data) toast.error(err.message);
        else setError(err.message);
      })
      .finally(() => {
        setLoading(false);
        setWorking(false);
      });
  }

  useEffect(() => {
    load({ from: '', to: '' });
  }, []);

  function handleApply(e) {
    e.preventDefault();
    if (from && to && from > to) {
      toast.error('The "From" date must be before the "To" date');
      return;
    }
    load({ from, to });
  }

  function handleClear() {
    setFrom('');
    setTo('');
    load({ from: '', to: '' });
  }

  // "1 Oct 2026 to 15 Dec 2026", or the default when no date is chosen
  function rangeText() {
    if (!range.from && !range.to) return 'All requests; spending for the last 6 months';
    const start = range.from ? formatDate(range.from) : 'the beginning';
    const end = range.to ? formatDate(range.to) : 'today';
    return `${start} to ${end}`;
  }

  function handleDownload() {
    const csv = analyticsToCsv(data, rangeText());
    downloadCsv(csv, `fixflow-analytics-${todayText()}.csv`);
  }

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load the analytics" text={error} />;

  const { totals, byCategory, technicians, recurring, spending } = data;
  const maxCategory = Math.max(0, ...byCategory.map((row) => row.count));
  const maxSpending = Math.max(0, ...spending.map((row) => row.total));

  return (
    <div>
      <PageHeader
        title="Analytics"
        subtitle="Your building's repairs and spending. Rejected and cancelled requests are not counted."
        action={<Button variant="secondary" onClick={handleDownload}><Download className="size-4" /> Download CSV</Button>}
      />

      <form onSubmit={handleApply} className="mb-4 flex flex-wrap items-end gap-3 rounded-xl bg-surface p-5 sm:p-6">
        <Input label="From" name="from" type="date" max={to || todayText()} value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" name="to" type="date" min={from} max={todayText()} value={to} onChange={(e) => setTo(e.target.value)} />
        <Button type="submit" loading={working}>
          Apply
        </Button>
        {(range.from || range.to) && (
          <Button type="button" variant="ghost" disabled={working} onClick={handleClear}>
            Clear
          </Button>
        )}
        <p className="w-full text-xs text-ink-3">Showing: {rangeText()}. The dates are when requests were reported.</p>
      </form>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Figure label="Requests" value={totals.requests} />
        <Figure label="Open" value={totals.open} hint="not completed yet" />
        <Figure label="Completed" value={totals.completed} />
        <Figure
          label="Average time to complete"
          value={totals.avgDaysToComplete === null ? '—' : `${totals.avgDaysToComplete} days`}
          hint="from report to the resident's confirmation"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Requests by category">
          {byCategory.length === 0 && <p className="text-sm text-ink-3">No requests yet.</p>}
          <ul className="space-y-3">
            {byCategory.map((row) => (
              <li key={row.category} className="grid grid-cols-[90px_1fr_32px] items-center gap-3 text-sm">
                <span>{row.category}</span>
                <Bar value={row.count} max={maxCategory} />
                <span className="text-right font-semibold">{row.count}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Spending from the building fund" subtitle="Money out per month: vendor payments and other spending (at most 12 months)">
          <ul className="space-y-3">
            {spending.map((row) => (
              <li key={row.month} className="text-sm">
                <div className="flex justify-between">
                  <span>{row.month}</span>
                  <span className="font-semibold">{taka(row.total)}</span>
                </div>
                <div className="mt-1 flex h-3 w-full overflow-hidden rounded-full bg-page">
                  <div className="h-3 bg-primary" style={{ width: `${maxSpending ? (row.vendors / maxSpending) * 100 : 0}%` }} />
                  <div className="h-3 bg-warning" style={{ width: `${maxSpending ? (row.other / maxSpending) * 100 : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex gap-4 text-xs text-ink-3">
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-primary" /> Vendors</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-warning" /> Other spending</span>
          </p>
        </Card>
      </div>

      <div className="mt-4">
        <Card title="Technician workload and ratings" subtitle="Jobs in your building. Rating is the residents' average, 1 to 5 stars.">
          {technicians.length === 0 ? (
            <p className="text-sm text-ink-3">No technician has worked here yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-ink-3">
                  <tr>
                    <th className="pb-2 font-medium">Technician</th>
                    <th className="pb-2 font-medium">Vendor</th>
                    <th className="pb-2 text-right font-medium">Open jobs</th>
                    <th className="pb-2 text-right font-medium">Completed</th>
                    <th className="pb-2 text-right font-medium">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {technicians.map((row) => (
                    <tr key={row.name}>
                      <td className="py-2 font-medium">{row.name}</td>
                      <td className="py-2 text-ink-2">{row.vendor}</td>
                      <td className="py-2 text-right">{row.open}</td>
                      <td className="py-2 text-right">{row.completed}</td>
                      <td className="py-2 text-right">
                        {row.rating === null ? <span className="text-ink-3">—</span> : `★ ${row.rating} (${row.ratingCount})`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4">
        <Card title="Recurring faults" subtitle={range.from ? 'The same kind of problem in the same place 2 or more times in this period' : 'The same kind of problem in the same place 2 or more times in the last 6 months'}>
          {recurring.length === 0 ? (
            <p className="text-sm text-ink-3">No problem has come back. Good!</p>
          ) : (
            <ul className="divide-y divide-line">
              {recurring.map((row) => (
                <li key={`${row.place}-${row.category}`} className="flex items-start justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold">{row.place}</p>
                    <p className="text-xs text-ink-3">
                      {row.category} · last on {formatDate(row.last)} · {row.codes.join(', ')}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-danger-soft px-2.5 py-1 text-xs font-semibold text-danger">
                    {row.count} times
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
