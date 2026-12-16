const STATUS_COLOURS = {
  Pending: 'bg-warning-soft text-warning',
  Countered: 'bg-primary-soft text-primary',
  Accepted: 'bg-success-soft text-success',
  Rejected: 'bg-danger-soft text-danger',
};

export function QuoteStatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLOURS[status]}`}>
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
