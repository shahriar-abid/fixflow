// error is the message under the field, className goes on the wrapper div
export default function Input({ label, error, id, className = '', ...props }) {
  const inputId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-2 block text-sm font-medium text-ink-2">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`h-9 w-full rounded-lg border bg-surface px-3 text-sm outline-none focus:border-primary disabled:opacity-50 ${error ? 'border-danger' : 'border-line'}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
