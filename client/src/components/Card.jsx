export default function Card({ title, subtitle, className = '', children }) {
  return (
    <div className={`rounded-xl border border-line bg-surface p-6 ${className}`}>
      {title && <h2 className="text-xl font-bold">{title}</h2>}
      {subtitle && <p className="mt-1 text-sm text-ink-3">{subtitle}</p>}
      {children && <div className={title ? 'mt-6' : ''}>{children}</div>}
    </div>
  );
}
