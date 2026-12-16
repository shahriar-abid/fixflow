import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// cn() joins Tailwind class names, used by every shadcn/ui component.
//   clsx      -> skips false/undefined:  cn('p-2', error && 'border-danger')
//   twMerge   -> later classes win:      cn('p-2', 'p-4') gives 'p-4'
// So a page can pass className="w-full" and it overrides the component's default.
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
