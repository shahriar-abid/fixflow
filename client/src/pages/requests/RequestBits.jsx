import { categoryIcon, priorityDot } from './requestOptions';

// coloured dot + priority name
export function PriorityLabel({ priority }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`size-2 rounded-full ${priorityDot(priority)}`} />
      {priority}
    </span>
  );
}

export function CategoryIcon({ category }) {
  const Icon = categoryIcon(category);
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-page text-ink-2" title={category}>
      <Icon className="size-4" />
    </span>
  );
}
