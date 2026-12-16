const STATUS_COLOURS = {
  Pending: 'bg-warning-soft text-warning',
  Countered: 'bg-blue-50 text-blue-700',
  Accepted: 'bg-success-soft text-success',
  Rejected: 'bg-danger-soft text-danger',
};

export function QuoteStatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOURS[status]}`}>
      {status}
    </span>
  );
}

// 4000 -> "৳4,000"
export function taka(amount) {
  return `৳${Number(amount).toLocaleString('en-IN')}`;
}

// the current price is the last offer
export function currentAmount(quote) {
  return quote.offers[quote.offers.length - 1].amount;
}
