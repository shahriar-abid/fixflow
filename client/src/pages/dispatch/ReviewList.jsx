import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';

import { getRequestsByStatus } from '../../api/dispatch';
import { getJobsToClose } from '../../api/requests';
import { REQUEST_STATUS } from '../../constants';
import { formatDate } from '../../lib/format';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';

// the three steps the manager works on
const TABS = [
  { status: REQUEST_STATUS.SUBMITTED, label: 'To review' },
  { status: REQUEST_STATUS.APPROVED, label: 'To send to a vendor' },
  { status: REQUEST_STATUS.VENDOR_REQUESTED, label: 'Waiting for the vendor' },
  // Member-1: Pending Verification and Reopened together
  { status: 'to-close', label: 'Check and reopened' },
];

export default function ReviewList() {
  const { requestVersion } = useOutletContext();
  const [status, setStatus] = useState(REQUEST_STATUS.SUBMITTED);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // load again when another tab is picked
  useEffect(() => {
    setLoading(true);
    setError('');
    const load = status === 'to-close' ? getJobsToClose() : getRequestsByStatus(status);
    load
      .then((res) => setRequests(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [status, requestVersion]);

  return (
    <div>
      <h1 className="text-2xl font-bold">Requests</h1>
      <p className="mb-4 mt-1 text-sm text-ink-3">Review new requests and send approved ones to a vendor.</p>

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.status}
            type="button"
            onClick={() => setStatus(tab.status)}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${
              status === tab.status ? 'bg-primary text-white' : 'border border-line bg-surface text-ink-2 hover:bg-page'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && <Loader />}
      {!loading && error && <EmptyState title="Could not load the requests" text={error} />}
      {!loading && !error && requests.length === 0 && <EmptyState title="Nothing here" text="No request is in this step right now." />}

      {!loading && !error && requests.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {requests.map((request) => (
            <li key={request._id}>
              <Link to={`/manager/requests/${request._id}`} className="block p-4 hover:bg-page">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-ink-3">{request.code}</p>
                    <p className="truncate font-semibold">{request.title}</p>
                    <p className="text-xs text-ink-3">
                      {request.scope === 'common' ? `Common area: ${request.area}` : `Flat ${request.flat.no}`} · {request.category} ·{' '}
                      {request.priority} · {request.reportedBy.name} · {formatDate(request.createdAt)}
                    </p>
                    {request.vendor && <p className="mt-1 text-xs text-ink-2">Vendor: {request.vendor.name}</p>}
                  </div>
                  <StatusBadge status={request.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
