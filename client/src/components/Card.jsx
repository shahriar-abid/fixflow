// white box used for every section; title and subtitle are optional
export default function Card({ title, subtitle, action, className = '', children }) {
  return (
    <div className={`rounded-xl bg-surface p-6 sm:p-8 ${className}`}>
      {title && (
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-ink-3">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children && <div className={title ? 'mt-6' : ''}>{children}</div>}
    </div>
  );
}
