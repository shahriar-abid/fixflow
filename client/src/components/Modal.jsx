import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, description, icon, footer, children }) {
  if (!open) return null;

  return (
    // clicking the dark background closes it
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      {/* stopPropagation: a click inside the box must not reach the background */}
      <div className="relative w-full max-w-lg rounded-xl bg-surface p-6 shadow-xl sm:p-8" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex size-8 items-center justify-center rounded-full text-ink-3 hover:bg-muted hover:text-ink"
        >
          <X className="size-4" />
        </button>

        {icon && <div className="mb-3">{icon}</div>}
        <h2 className="pr-8 text-xl font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-ink-3">{description}</p>}

        <div className="mt-5">{children}</div>

        {footer && <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>
  );
}
