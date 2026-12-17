import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

// one clickable row in a list card: icon, small code, title, grey line, and something on the right
// icon is a lucide icon component, right is any JSX (a badge, a price)
// extra: a button next to the link, not inside it
export default function ListRow({ to, icon: Icon, code, title, meta, right, extra }) {
  return (
    <li className="sm:flex sm:items-center">
      <Link to={to} className="flex min-w-0 flex-1 items-center gap-4 px-5 py-4 transition-colors hover:bg-page sm:px-6">
        {Icon && (
          <span className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-page text-ink-2 sm:flex">
            <Icon className="size-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          {code && <p className="font-mono text-xs text-ink-3">{code}</p>}
          <p className="truncate font-semibold">{title}</p>
          {meta && <p className="mt-0.5 truncate text-sm text-ink-3">{meta}</p>}
        </div>
        {right && <div className="flex shrink-0 flex-col items-end gap-1 text-right">{right}</div>}
        <ChevronRight className="hidden size-5 shrink-0 text-ink-3 sm:block" />
      </Link>
      {extra && <div className="px-5 pb-4 sm:py-4 sm:pl-0 sm:pr-6">{extra}</div>}
    </li>
  );
}
