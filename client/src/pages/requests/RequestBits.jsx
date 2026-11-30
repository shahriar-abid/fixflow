import { categoryIcon, categoryLabel, urgencyInfo } from './requestOptions';

// Small display pieces used on several request pages.

// "● Medium" - a coloured dot and the urgency name
export function UrgencyLabel({ urgency }) {
  const info = urgencyInfo(urgency);
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`size-2 rounded-full ${info.dot}`} />
      {info.label}
    </span>
  );
}

// The grey square with the category's icon
export function CategoryIcon({ category }) {
  const Icon = categoryIcon(category);
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-page text-ink-2" title={categoryLabel(category)}>
      <Icon className="size-4" />
    </span>
  );
}
