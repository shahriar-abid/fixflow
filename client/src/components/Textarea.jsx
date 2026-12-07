export default function Textarea({ label, error, id, className = '', ...props }) {
  const textareaId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={textareaId} className="mb-2 block text-sm font-medium text-ink-2">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={`w-full rounded-lg border bg-surface px-3 py-2 text-sm outline-none focus:border-primary disabled:opacity-50 ${error ? 'border-danger' : 'border-line'}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
