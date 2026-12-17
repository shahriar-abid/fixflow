// action is an optional button under the text
export default function EmptyState({ title, text, action }) {
  return (
    <div className="rounded-xl bg-surface px-6 py-16 text-center">
      <h3 className="text-xl font-semibold text-ink">{title}</h3>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-3">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
