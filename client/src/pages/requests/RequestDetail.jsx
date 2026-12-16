import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, Pencil, Trash2 } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { getRequest } from '../../api/requests';
import { formatDateTime } from '../../lib/format';
import { REQUEST_STATUS } from '../../constants';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import VisitPanel from '../dispatch/VisitPanel';
import { WorkReport } from '../dispatch/WorkProgress';
import CancelRequestModal from './CancelRequestModal';
import RepairCheck from './RepairCheck';
import RequestComments from './RequestComments';
import RequestTimeline from './RequestTimeline';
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

  useEffect(() => {
    setLoading(true);
    getRequest(id)
      .then((res) => setRequest(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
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
      <Link to="/resident/requests" className="text-sm font-semibold text-primary hover:underline">
        ← Back to My Requests
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-ink-3">{request.code}</p>
              <h1 className="mt-1 text-xl font-bold sm:text-2xl">{request.title}</h1>
            </div>
            <StatusBadge status={request.status} />
          </div>

          <dl className="mt-6 grid gap-5 border-b border-line pb-6 text-sm sm:grid-cols-2">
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
            <Detail label="Submitted">{formatDateTime(request.createdAt)}</Detail>
            {request.preferredTech && <Detail label="Preferred technician">{request.preferredTech}</Detail>}
            {request.asset && (
              <Detail label="Appliance">
                {request.asset.name} <span className="font-mono text-xs text-ink-3">{request.asset.code}</span>
              </Detail>
            )}
          </dl>

          <h2 className="mt-6 text-sm font-semibold">Description</h2>
          {/* pre-line keeps the typed line breaks */}
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-2">{request.description}</p>

          {request.photos.length > 0 && (
            <>
              <h2 className="mt-6 text-sm font-semibold">Photos ({request.photos.length})</h2>
              <div className="mt-2 flex flex-wrap gap-3">
                {request.photos.map((photo) => (
                  <a key={photo.publicId} href={photo.url} target="_blank" rel="noreferrer">
                    <img src={photo.url} alt="Request photo" className="size-28 rounded-lg border border-line object-cover hover:opacity-90" />
                  </a>
                ))}
              </div>
            </>
          )}
        </section>

        <aside className="rounded-xl border border-line bg-surface p-5 lg:self-start">
          {canChange && (
            <>
              <h2 className="font-semibold">Actions</h2>
              <p className="mt-1 text-sm text-ink-3">The manager has not reviewed this yet, so you can still change it.</p>
              <div className="mt-4 space-y-2">
                <Button variant="secondary" className="w-full" onClick={() => navigate(`/resident/requests/${id}/edit`)}>
                  <Pencil className="size-4" /> Edit request
                </Button>
                <Button variant="danger" className="w-full" onClick={() => setShowCancel(true)}>
                  <Trash2 className="size-4" /> Cancel request
                </Button>
              </div>
            </>
          )}

          {request.status === REQUEST_STATUS.REJECTED && (
            <>
              <h2 className="font-semibold text-danger">Rejected</h2>
              <p className="mt-1 text-sm text-ink-2">{request.rejectReason}</p>
              {canResend && (
                <Button className="mt-4 w-full" onClick={() => navigate(`/resident/requests/${id}/edit`)}>
                  <Pencil className="size-4" /> Edit and resend
                </Button>
              )}
            </>
          )}

          {request.status === REQUEST_STATUS.CANCELLED && (
            <>
              <h2 className="font-semibold">Cancelled</h2>
              <p className="mt-1 text-sm text-ink-3">Reason: {request.cancelReason}</p>
            </>
          )}

          {!canChange && request.status !== REQUEST_STATUS.REJECTED && request.status !== REQUEST_STATUS.CANCELLED && (
            <>
              <h2 className="font-semibold">{request.status}</h2>
              <p className="mt-1 text-sm text-ink-3">This request can no longer be edited or cancelled.</p>
              {request.vendor && <p className="mt-3 text-sm">Vendor: {request.vendor.name}</p>}
              {request.technician && <p className="text-sm">Technician: {request.technician.name}</p>}
              {isMine && <VisitPanel request={request} onRequested={(reschedule) => setRequest({ ...request, reschedule })} />}
              {isMine && <RepairCheck request={request} onUpdated={setRequest} />}
            </>
          )}
        </aside>
      </div>

      <div className="mt-6 max-w-3xl space-y-6">
        {isMine && request.work?.submittedAt && <WorkReport work={request.work} />}
        <RequestTimeline history={request.statusHistory} />
        {/* someone else's common-area request: the timeline only */}
        {isMine && <RequestComments requestId={id} />}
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

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="mt-1 font-medium">{children}</dd>
    </div>
  );
}
