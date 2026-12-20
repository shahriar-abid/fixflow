import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { getRequest } from '../../api/requests';
import { REQUEST_STATUS } from '../../constants';
import { formatDateTime } from '../../lib/format';
import Card from '../../components/Card';
import Detail from '../../components/Detail';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import Photos from '../../components/Photos';
import StatusBadge from '../../components/StatusBadge';
import ReviewPanel from './ReviewPanel';
import SendPanel from './SendPanel';
import ManagerCloseActions from '../requests/ManagerCloseActions';
import AiSuggestion from '../ai/AiSuggestion';
import RequestTimeline from '../requests/RequestTimeline';
import { PriorityLabel } from '../requests/RequestBits';

// one request for the manager: the details, then the action for its status
export default function ReviewRequest() {
  const { id } = useParams();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    getRequest(id)
      .then((res) => setRequest(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [id]);

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not open this request" text={error} />;

  const place = request.scope === 'common' ? `Common area: ${request.area}` : `Flat ${request.flat.no}`;

  return (
    <div>
      <PageHeader
        back={{ to: '/manager/requests', label: 'Requests' }}
        code={request.code}
        title={request.title}
        badge={<StatusBadge status={request.status} />}
        action={
          <Link to={`/manager/requests/${id}/activity`} className="inline-flex h-11 items-center rounded-full bg-muted px-5 font-semibold hover:bg-line">
            Timeline and comments
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <dl className="grid gap-6 sm:grid-cols-2">
              <Detail label="Where">{place}</Detail>
              <Detail label="Category">{request.category}</Detail>
              <Detail label="Priority">
                <PriorityLabel priority={request.priority} />
              </Detail>
              <Detail label="Reported by">
                {request.reportedBy.name}
                {request.reportedBy.phone ? ` (${request.reportedBy.phone})` : ''}
              </Detail>
              <Detail label="Quote handled by">{request.handler === 'payer' ? 'The resident' : 'The manager'}</Detail>
              {request.preferredTech && <Detail label="Preferred technician">{request.preferredTech}</Detail>}
            </dl>

            <div className="mt-8 border-t border-line pt-6">
              <h2 className="font-semibold">Description</h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-2">{request.description}</p>
            </div>

            {request.status === REQUEST_STATUS.SUBMITTED && <AiSuggestion request={request} onApplied={load} />}

            {request.photos.length > 0 && (
              <div className="mt-6">
                <Photos photos={request.photos} />
              </div>
            )}
          </Card>

          <RequestTimeline history={request.statusHistory} />
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <Card>
            {request.status === REQUEST_STATUS.SUBMITTED && <ReviewPanel key={request.updatedAt} request={request} onDone={load} />}
            {request.status === REQUEST_STATUS.APPROVED && <SendPanel request={request} onDone={load} />}
            {request.status !== REQUEST_STATUS.SUBMITTED && request.status !== REQUEST_STATUS.APPROVED && (
              <>
                <h2 className="text-xl font-semibold">{request.status}</h2>
                {request.status === REQUEST_STATUS.REJECTED && <p className="mt-1 text-sm text-ink-2">{request.rejectReason}</p>}
                <dl className="mt-5 space-y-4">
                  {request.vendor && <Detail label="Vendor">{request.vendor.name}</Detail>}
                  {request.technician && <Detail label="Technician">{request.technician.name}</Detail>}
                  {request.inspectionVisit && request.inspectionVisit.at && (
                    <Detail label="Inspection"><span className="mono">{formatDateTime(request.inspectionVisit.at)}</span></Detail>
                  )}
                </dl>
                <ManagerCloseActions request={request} onDone={load} />
              </>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
