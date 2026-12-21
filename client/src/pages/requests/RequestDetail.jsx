import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MapPin, Pencil, Trash2 } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { getRequest } from '../../api/requests';
import { formatDateTime } from '../../lib/format';
import { REQUEST_STATUS } from '../../constants';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Detail from '../../components/Detail';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import Photos from '../../components/Photos';
import StatusBadge from '../../components/StatusBadge';
import VisitPanel from '../dispatch/VisitPanel';
import { WorkReport } from '../dispatch/WorkProgress';
import CancelRequestModal from './CancelRequestModal';
import RepairCheck from './RepairCheck';
import RequestComments from './RequestComments';
import RequestTimeline from './RequestTimeline';
import RequestProgress from './RequestProgress';
import RequestQuotes from './RequestQuotes';
import { CategoryIcon, PriorityLabel } from './RequestBits';
import { handlerLabel, placeLabel } from './requestOptions';

export default function RequestDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCancel, setShowCancel] = useState(false);

  function load() {
    getRequest(id)
      .then((res) => setRequest(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    setLoading(true);
    load();
  }, [id]);

  if (loading) return <Loader />;

  if (error) {
    return (
      <EmptyState
        title="Could not open this request"
        text={error}
        action={<Button variant="secondary" onClick={() => navigate('/resident/requests')}>Back to My Requests</Button>}
      />
    );
  }

  // a common-area request can be someone else's: then it is read-only
  const isMine = request.reportedBy._id === user._id;
  const canChange = isMine && request.status === REQUEST_STATUS.SUBMITTED;
  const canResend = isMine && request.status === REQUEST_STATUS.REJECTED;

  return (
    <div>
      <PageHeader
        back={{ to: '/resident/requests', label: 'My Requests' }}
        code={request.code}
        title={request.title}
        badge={<StatusBadge status={request.status} />}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0">
          <Card>
            <RequestProgress status={request.status} />

            <dl className="mt-8 grid gap-6 sm:grid-cols-2">
              <Detail label="Where">
                <span className="flex items-center gap-2">
                  <MapPin className="size-4 text-ink-3" />
                  {request.building.name} · {placeLabel(request)}
                </span>
              </Detail>
              <Detail label="Reported by">{isMine ? 'You' : request.reportedBy.name}</Detail>
              <Detail label="Category">
                <span className="flex items-center gap-2">
                  <CategoryIcon category={request.category} />
                  {request.category}
                </span>
              </Detail>
              <Detail label="Priority">
                <PriorityLabel priority={request.priority} />
              </Detail>
              <Detail label="Quote handled by">{handlerLabel(request.handler)}</Detail>
              <Detail label="Submitted"><span className="mono">{formatDateTime(request.createdAt)}</span></Detail>
              {request.preferredTech && <Detail label="Preferred technician">{request.preferredTech}</Detail>}
              {request.asset && (
                <Detail label="Appliance">
                  {request.asset.name} <span className="font-mono text-xs text-ink-3">{request.asset.code}</span>
                </Detail>
              )}
            </dl>

            <div className="mt-8 border-t border-line pt-6">
              <h2 className="font-semibold">Description</h2>
              {/* pre-line keeps the typed line breaks */}
              <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-2">{request.description}</p>
            </div>

            {request.photos.length > 0 && (
              <div className="mt-6">
                <h2 className="mb-3 font-semibold">Photos ({request.photos.length})</h2>
                <Photos photos={request.photos} />
              </div>
            )}
          </Card>
        </div>

        {/* beside both rows on a computer, between them on a phone */}
        <aside className="space-y-4 lg:row-span-2">
          {canChange && (
            <Card title="Actions" subtitle="The manager has not reviewed this yet, so you can still change it.">
              <div className="space-y-2">
                <Button variant="secondary" className="w-full" onClick={() => navigate(`/resident/requests/${id}/edit`)}>
                  <Pencil className="size-4" /> Edit request
                </Button>
                <Button variant="danger" className="w-full" onClick={() => setShowCancel(true)}>
                  <Trash2 className="size-4" /> Cancel request
                </Button>
              </div>
            </Card>
          )}

          {request.status === REQUEST_STATUS.REJECTED && (
            <Card title="Rejected" subtitle={request.rejectReason}>
              {canResend && (
                <Button className="w-full" onClick={() => navigate(`/resident/requests/${id}/edit`)}>
                  <Pencil className="size-4" /> Edit and resend
                </Button>
              )}
            </Card>
          )}

          {request.status === REQUEST_STATUS.CANCELLED && <Card title="Cancelled" subtitle={`Reason: ${request.cancelReason}`} />}

          {!canChange && request.status !== REQUEST_STATUS.REJECTED && request.status !== REQUEST_STATUS.CANCELLED && (
            <Card title="Who is on it" subtitle="This request can no longer be edited or cancelled.">
              <dl className="space-y-4">
                <Detail label="Vendor">{request.vendor ? request.vendor.name : 'Not sent yet'}</Detail>
                <Detail label="Technician">{request.technician ? request.technician.name : 'Not assigned yet'}</Detail>
              </dl>
              {isMine && <VisitPanel request={request} onRequested={(reschedule) => setRequest({ ...request, reschedule })} />}
              {isMine && <RepairCheck request={request} onUpdated={setRequest} />}
            </Card>
          )}

          {isMine && <RequestQuotes requestId={id} onChanged={load} />}
        </aside>

        <div className="min-w-0 space-y-4">
          {isMine && request.work?.submittedAt && <WorkReport work={request.work} />}
          <RequestTimeline history={request.statusHistory} />
          {/* someone else's common-area request: the timeline only */}
          {isMine && <RequestComments requestId={id} />}
        </div>
      </div>

      {canChange && (
        <CancelRequestModal
          request={request}
          open={showCancel}
          onClose={() => setShowCancel(false)}
          onCancelled={(updated) => {
            setShowCancel(false);
            setRequest(updated);
          }}
        />
      )}
    </div>
  );
}
