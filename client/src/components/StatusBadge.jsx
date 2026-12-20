import { REQUEST_COLOURS } from '../constants/statusColours';
import Badge from './Badge';

// the status of a request
export default function StatusBadge({ status }) {
  return <Badge colour={REQUEST_COLOURS[status]}>{status}</Badge>;
}
