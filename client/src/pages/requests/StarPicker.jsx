import { Star } from 'lucide-react';

// without onChange it only shows the stars
export default function StarPicker({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange(n)}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className="text-warning disabled:cursor-default"
        >
          <Star className={`size-7 ${n <= value ? 'fill-current' : 'text-line'}`} />
        </button>
      ))}
    </div>
  );
}
