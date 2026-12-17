import { formatDate } from '../../lib/format';

// a topic with its decision and action items, when there are any; children are buttons
export default function TopicItem({ topic, children }) {
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="break-words font-semibold">{topic.title}</p>
          {topic.details && <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-ink-2">{topic.details}</p>}
          <p className="mt-0.5 text-sm text-ink-3">Suggested by {topic.suggestedBy.name}</p>
        </div>
        {children && <div className="shrink-0">{children}</div>}
      </div>

      {topic.decision && (
        <div className="mt-3 rounded-xl bg-page px-4 py-3">
          <p className="text-sm text-ink-3">Decision, written by {topic.decidedBy.name}</p>
          <p className="mt-1 whitespace-pre-wrap break-words font-medium">{topic.decision}</p>
          {topic.actions.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {topic.actions.map((action) => (
                <li key={action._id}>{action.what}: <span className="font-semibold">{action.who}</span>, by {formatDate(action.by)}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}
