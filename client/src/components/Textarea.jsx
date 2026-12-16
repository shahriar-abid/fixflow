export default function Textarea({ label, error, id, className = '', ...props }) {
  const textareaId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={textareaId} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={`w-full rounded-lg border bg-surface px-3.5 py-2.5 text-base outline-none transition-colors placeholder:text-ink-3 focus:border-ink focus:ring-4 focus:ring-black/5 disabled:bg-page disabled:opacity-60 ${error ? 'border-danger' : 'border-line'}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
