import { formatDateTime } from '../../lib/format';
import StatusBadge from '../../components/StatusBadge';

// history: request.statusHistory, written by changeStatus() on the server
export default function RequestTimeline({ history }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="font-semibold">Timeline</h2>
      <ol className="mt-4 space-y-4">
        {history.map((row) => (
          <li key={row._id} className="border-l-2 border-line pl-4">
            <StatusBadge status={row.status} />
            <p className="mt-1 text-sm">
              {row.by ? (
                <>
                  <span className="font-medium">{row.by.name}</span> <span className="capitalize text-ink-3">({row.by.role})</span>
                </>
              ) : (
                <span className="text-ink-3">Unknown</span>
              )}
              <span className="text-ink-3"> · {formatDateTime(row.at)}</span>
            </p>
            {row.note && <p className="mt-1 text-sm text-ink-2">{row.note}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
