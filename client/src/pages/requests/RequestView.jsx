import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

import { getRequest } from '../../api/requests';
import { formatDateTime } from '../../lib/format';
import Card from '../../components/Card';
import Detail from '../../components/Detail';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import Photos from '../../components/Photos';
import StatusBadge from '../../components/StatusBadge';
import RequestComments from './RequestComments';
import RequestProgress from './RequestProgress';
import RequestTimeline from './RequestTimeline';
import { PriorityLabel } from './RequestBits';
import { placeLabel } from './requestOptions';

// The read-only request page for the manager, vendor and technician:
// /manager/requests/:id/activity, /vendor/requests/:id, /technician/requests/:id
export default function RequestView() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getRequest(id)
      .then((res) => setRequest(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not open this request" text={error} />;

  return (
    <div>
      {/* back to wherever the link was clicked, so a button instead of PageHeader's link */}
      <button type="button" onClick={() => navigate(-1)} className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" /> Back
      </button>

      <div className="mb-8">
        <p className="mb-1 font-mono text-sm text-ink-3">{request.code}</p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold sm:text-[40px] sm:leading-[44px]">{request.title}</h1>
          <StatusBadge status={request.status} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <RequestProgress status={request.status} />
            <h2 className="mt-8 font-semibold">Description</h2>
            <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-2">{request.description}</p>
            {user.role === 'technician' && request.repairVisit?.at && (
              <Link to={`/technician/requests/${id}/work`} className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">Open repair report →</Link>
            )}
            {request.photos.length > 0 && (
              <div className="mt-6">
                <Photos photos={request.photos} />
              </div>
            )}
          </Card>
          <RequestTimeline history={request.statusHistory} />
          <RequestComments requestId={id} />
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <Card title="Details">
            <dl className="space-y-5">
              <Detail label="Where">
                {request.building.name} · {placeLabel(request)}
              </Detail>
              <Detail label="Category">{request.category}</Detail>
              <Detail label="Priority">
                <PriorityLabel priority={request.priority} />
              </Detail>
              <Detail label="Reported by">
                {request.reportedBy.name}
                {request.reportedBy.phone ? ` (${request.reportedBy.phone})` : ''}
              </Detail>
              <Detail label="Submitted"><span className="mono">{formatDateTime(request.createdAt)}</span></Detail>
              {request.vendor && <Detail label="Vendor">{request.vendor.name}</Detail>}
              {request.technician && <Detail label="Technician">{request.technician.name}</Detail>}
              {request.preferredTech && <Detail label="Preferred technician">{request.preferredTech}</Detail>}
              {request.asset && (
                <Detail label="Appliance">
                  {request.asset.name} <span className="font-mono text-xs text-ink-3">{request.asset.code}</span>
                </Detail>
              )}
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
