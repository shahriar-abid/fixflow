import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-primary text-white hover:bg-primary-dark',
  secondary: 'border border-line bg-surface text-ink-2 hover:bg-page',
  danger: 'bg-danger text-white hover:opacity-90',
  ghost: 'text-ink-2 hover:bg-page',
  link: 'text-primary hover:underline',
};

const SIZES = {
  md: 'h-9 px-4',
  sm: 'h-8 px-3',
  icon: 'h-9 w-9',
};

export default function Button({ variant = 'primary', size = 'md', loading = false, disabled = false, className = '', children, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      disabled={loading || disabled}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
