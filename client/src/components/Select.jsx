// options: [{ value, label }]
export default function Select({ label, error, id, options = [], placeholder, className = '', ...props }) {
  const selectId = id || props.name;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`h-11 w-full rounded-lg border bg-surface px-3.5 text-base outline-none transition-colors placeholder:text-ink-3 focus:border-ink focus:ring-4 focus:ring-black/5 disabled:bg-page disabled:opacity-60 ${error ? 'border-danger' : 'border-line'}`}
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
