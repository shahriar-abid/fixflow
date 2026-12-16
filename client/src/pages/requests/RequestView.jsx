import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

import { getRequest } from '../../api/requests';
import { formatDateTime } from '../../lib/format';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import RequestComments from './RequestComments';
import RequestTimeline from './RequestTimeline';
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
    <div className="max-w-3xl space-y-6">
      {/* back to wherever the link was clicked */}
      <button type="button" onClick={() => navigate(-1)} className="text-sm font-semibold text-primary hover:underline">
        ← Back
      </button>

      <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-ink-3">{request.code}</p>
            <h1 className="mt-1 text-xl font-bold sm:text-2xl">{request.title}</h1>
            <p className="mt-1 text-sm text-ink-3">
              {request.building.name} · {placeLabel(request)} · {request.category} · {request.priority}
            </p>
          </div>
          <StatusBadge status={request.status} />
        </div>

        <p className="mt-4 whitespace-pre-line text-sm text-ink-2">{request.description}</p>
        {user.role === 'technician' && request.repairVisit?.at && (
          <Link to={`/technician/requests/${id}/work`} className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">Open repair report →</Link>
        )}

        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <Detail label="Reported by">
            {request.reportedBy.name}
            {request.reportedBy.phone ? ` (${request.reportedBy.phone})` : ''}
          </Detail>
          <Detail label="Submitted">{formatDateTime(request.createdAt)}</Detail>
          {request.vendor && <Detail label="Vendor">{request.vendor.name}</Detail>}
          {request.technician && <Detail label="Technician">{request.technician.name}</Detail>}
          {request.preferredTech && <Detail label="Preferred technician">{request.preferredTech}</Detail>}
          {request.asset && (
            <Detail label="Appliance">
              {request.asset.name} <span className="font-mono text-xs text-ink-3">{request.asset.code}</span>
            </Detail>
          )}
        </dl>

        {request.photos.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-3">
            {request.photos.map((photo) => (
              <a key={photo.publicId} href={photo.url} target="_blank" rel="noreferrer">
                <img src={photo.url} alt="Request photo" className="size-24 rounded-lg border border-line object-cover" />
              </a>
            ))}
          </div>
        )}
      </section>

      <RequestTimeline history={request.statusHistory} />
      <RequestComments requestId={id} />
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
