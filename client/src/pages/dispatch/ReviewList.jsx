import { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';

import { getRequestsByStatus } from '../../api/dispatch';
import { getJobsToClose } from '../../api/requests';
import { REQUEST_STATUS } from '../../constants';
import { formatDate } from '../../lib/format';
import EmptyState from '../../components/EmptyState';
import ListRow from '../../components/ListRow';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import Tabs from '../../components/Tabs';
import { PriorityLabel } from '../requests/RequestBits';
import { categoryIcon } from '../requests/requestOptions';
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
  // the home page links to a tab with ?tab=
  const [params] = useSearchParams();
  const [status, setStatus] = useState(params.get('tab') || REQUEST_STATUS.SUBMITTED);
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
      <PageHeader title="Requests" subtitle="Review new requests and send approved ones to a vendor." />

      <Tabs tabs={TABS.map((tab) => ({ value: tab.status, label: tab.label }))} value={status} onChange={setStatus} />

      {loading && <Loader />}
      {!loading && error && <EmptyState title="Could not load the requests" text={error} />}
      {!loading && !error && requests.length === 0 && <EmptyState title="Nothing here" text="No request is in this step right now." />}

      {!loading && !error && requests.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
          {requests.map((request) => (
            <ListRow
              key={request._id}
              to={`/manager/requests/${request._id}`}
              icon={categoryIcon(request.category)}
              code={request.code}
              title={request.title}
              meta={`${request.scope === 'common' ? `Common area: ${request.area}` : `Flat ${request.flat.no}`} · ${request.reportedBy.name} · ${formatDate(request.createdAt)}${request.vendor ? ` · Vendor: ${request.vendor.name}` : ''}`}
              right={
                <>
                  <StatusBadge status={request.status} />
                  <span className="text-sm">
                    <PriorityLabel priority={request.priority} />
                  </span>
                </>
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}
