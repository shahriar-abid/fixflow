// the box of Input, Select and Textarea
export function fieldStyle(error) {
  const border = error ? 'border-danger' : 'border-line';
  return `w-full rounded-lg border bg-surface px-3.5 text-base outline-none transition-colors placeholder:text-ink-3 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:bg-page disabled:opacity-60 ${border}`;
}
