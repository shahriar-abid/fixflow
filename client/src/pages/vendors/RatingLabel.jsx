// rating: { average, count } from the server
export default function RatingLabel({ rating }) {
  if (rating.count === 0) return <span className="text-ink-3">No ratings yet</span>;
  return (
    <span className="font-medium">
      ★ {rating.average} <span className="font-normal text-ink-3">({rating.count})</span>
    </span>
  );
}
