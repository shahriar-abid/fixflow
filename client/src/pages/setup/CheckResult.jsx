import { formatDateTime } from '../../lib/format';
import Button from '../../components/Button';

const COLOURS = {
  Working: 'bg-success-soft text-success',
  'Not working': 'bg-danger-soft text-danger',
  Missing: 'bg-warning-soft text-warning',
  Pending: 'bg-warning-soft text-warning',
  Approved: 'bg-success-soft text-success',
  Rejected: 'bg-muted text-ink-2',
};

function Row({ name, photo, label, children }) {
  return (
    <li className="py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {photo && photo.url && (
            <a href={photo.url} target="_blank" rel="noreferrer">
              <img src={photo.url} alt={name} className="size-12 rounded-lg object-cover" />
            </a>
          )}
          <span className="min-w-0 break-words font-medium">{name}</span>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${COLOURS[label]}`}>{label}</span>
      </div>
      {children}
    </li>
  );
}

// one sent move-in check. onAnswer(itemId, decision) is only given to the manager
export default function CheckResult({ check, onAnswer }) {
  return (
    <div>
      <p className="text-sm text-ink-3">
        {check.by.name ? `${check.by.name} · ` : ''}{formatDateTime(check.createdAt)}
      </p>
      <ul className="divide-y divide-line">
        {check.items.map((item) => (
          <Row key={item._id} name={item.name} photo={item.photo} label={item.condition} />
        ))}
      </ul>

      {check.newItems.length > 0 && (
        <>
          <h3 className="mt-4 font-semibold">Found, not on the list</h3>
          <ul className="divide-y divide-line">
            {check.newItems.map((item) => (
              <Row key={item._id} name={`${item.name} (${item.type})`} photo={item.photo} label={item.status}>
                {onAnswer && item.status === 'Pending' && (
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" onClick={() => onAnswer(item._id, 'Approved')}>Approve</Button>
                    <Button size="sm" variant="secondary" onClick={() => onAnswer(item._id, 'Rejected')}>Reject</Button>
                  </div>
                )}
              </Row>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
