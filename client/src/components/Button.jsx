import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-primary text-white hover:bg-primary-dark',
  secondary: 'bg-muted text-ink hover:bg-line',
  danger: 'bg-danger text-white hover:opacity-90',
  ghost: 'text-ink-2 hover:bg-muted',
  link: 'text-primary underline-offset-4 hover:underline',
};

const SIZES = {
  md: 'h-11 px-5 text-base',
  sm: 'h-9 px-4 text-sm',
  icon: 'h-11 w-11',
};

// colours and the corner size come from src/index.css
export default function Button({ variant = 'primary', size = 'md', loading = false, disabled = false, className = '', children, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-button font-semibold tracking-wide transition-colors disabled:pointer-events-none disabled:opacity-40 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      disabled={loading || disabled}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
