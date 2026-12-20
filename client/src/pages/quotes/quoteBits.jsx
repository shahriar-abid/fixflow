import Badge from '../../components/Badge';
import { QUOTE_COLOURS } from '../../constants/statusColours';

export function QuoteStatusBadge({ status }) {
  return <Badge colour={QUOTE_COLOURS[status]}>{status}</Badge>;
}

// 4000 -> "৳4,000"
export function taka(amount) {
  return `৳${Number(amount).toLocaleString('en-IN')}`;
}

// the current price is the last offer
export function currentAmount(quote) {
  return quote.offers[quote.offers.length - 1].amount;
}
