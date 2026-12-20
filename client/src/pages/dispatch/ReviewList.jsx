import { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';

import { getRequestsByStatus } from '../../api/dispatch';
import { getJobsToClose } from '../../api/requests';
import { REQUEST_STATUS } from '../../constants';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import RequestTable from '../../components/RequestTable';
import Tabs from '../../components/Tabs';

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
        <div className="overflow-hidden box">
          <RequestTable requests={requests} path="/manager/requests" full />
        </div>
      )}
    </div>
  );
}
