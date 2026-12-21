import { REQUEST_COLOURS } from '../constants/statusColours';
import Badge from './Badge';

// the status of a request
export default function StatusBadge({ status, outlined = false }) {
  const colour = REQUEST_COLOURS[status] || 'bg-muted text-ink-2';
  return <Badge colour={outlined ? `${colour} border border-current` : colour}>{status}</Badge>;
}
