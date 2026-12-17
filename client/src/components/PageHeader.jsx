import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

// the top of every page: optional back link, small code, big title, badge, text and a button on the right
// back: { to, label }
export default function PageHeader({ back, code, title, badge, subtitle, action }) {
  return (
    <div className="mb-8">
      {back && (
        <Link to={back.to} className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-3 hover:text-ink">
          <ArrowLeft className="size-4" /> {back.label}
        </Link>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {code && <p className="mb-1 font-mono text-sm text-ink-3">{code}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold sm:text-[40px] sm:leading-[44px]">{title}</h1>
            {badge}
          </div>
          {subtitle && <p className="mt-2 max-w-2xl text-ink-3">{subtitle}</p>}
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
      </div>
    </div>
  );
}
