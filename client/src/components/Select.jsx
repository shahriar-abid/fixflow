// options: [{ value, label }]
export default function Select({ label, error, id, options = [], placeholder, className = '', ...props }) {
  const selectId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="mb-2 block text-sm font-medium text-ink-2">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`h-9 w-full rounded-lg border bg-surface px-3 text-sm outline-none focus:border-primary disabled:opacity-50 ${error ? 'border-danger' : 'border-line'}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
