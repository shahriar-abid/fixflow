import { Link, useNavigate } from 'react-router-dom';

import { formatDate } from '../lib/format';
import { PriorityLabel } from '../pages/requests/RequestBits';
import { placeLabel } from '../pages/requests/requestOptions';
import StatusBadge from './StatusBadge';

// a list of requests as a table; its look is .list-table in src/index.css
// path: where a row opens, without the id. full: also show place, person and priority
export default function RequestTable({ requests, path, full = false }) {
  const navigate = useNavigate();
  return (
    <table className="list-table">
      <thead>
        <tr>
          <th className="hidden sm:table-cell">Code</th>
          <th className="max-sm:pl-5">Request</th>
          {full && <th className="hidden md:table-cell">Place</th>}
          {full && <th className="hidden md:table-cell">Reported by</th>}
          {full && <th className="hidden sm:table-cell">Priority</th>}
          <th>Status</th>
          <th className="hidden sm:table-cell">Reported</th>
        </tr>
      </thead>
      <tbody>
        {requests.map((request) => (
          <tr key={request._id} className="cursor-pointer" onClick={() => navigate(`${path}/${request._id}`)}>
            <td className="mono hidden text-ink-3 sm:table-cell">{request.code}</td>
            <td className="max-sm:pl-5">
              <Link to={`${path}/${request._id}`} className="font-semibold hover:text-primary">{request.title}</Link>
              {/* phone: the hidden columns, under the title */}
              <p className="mono mt-1 text-ink-3 sm:hidden">{request.code}<br />{formatDate(request.createdAt)}</p>
              {full && <p className="mt-1 text-xs sm:hidden"><PriorityLabel priority={request.priority} /></p>}
              {full && <p className="mt-1 text-xs text-ink-3 md:hidden">{placeLabel(request)} · {request.reportedBy.name}</p>}
            </td>
            {full && <td className="hidden md:table-cell">{placeLabel(request)}</td>}
            {full && <td className="hidden md:table-cell">{request.reportedBy.name}</td>}
            {full && <td className="hidden sm:table-cell"><PriorityLabel priority={request.priority} /></td>}
            <td><StatusBadge status={request.status} /></td>
            <td className="mono hidden text-ink-3 sm:table-cell">{formatDate(request.createdAt)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
