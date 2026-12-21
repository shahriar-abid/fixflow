import { formatDateTime } from '../../lib/format';
import Card from '../../components/Card';
import StatusBadge from '../../components/StatusBadge';

// history: request.statusHistory, written by changeStatus() on the server
export default function RequestTimeline({ history }) {
  return (
    <Card title="Timeline">
      <ol>
        {history.map((row, index) => (
          // a dot for each step, joined by a line except after the last one
          <li key={row._id} className="relative flex gap-4 pb-6 last:pb-0">
            {index < history.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-line" />}
            <span className={`relative mt-1.5 size-[11px] shrink-0 rounded-full ${index === history.length - 1 ? 'bg-primary' : 'border-2 border-ink-3 bg-surface'}`} />
            <div>
              <StatusBadge status={row.status} />
              <p className="mt-1.5 text-sm">
                {row.by ? (
                  <>
                    <span className="font-medium">{row.by.name}</span> <span className="capitalize text-ink-3">({row.by.role})</span>
                  </>
                ) : (
                  <span className="text-ink-3">Unknown</span>
                )}
                <span className="mono ml-2 text-ink-3">{formatDateTime(row.at)}</span>
              </p>
              {row.note && <p className="mt-1 text-sm text-ink-2">{row.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
