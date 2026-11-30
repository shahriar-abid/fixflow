import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, Pencil, Trash2 } from 'lucide-react';

import { getRequest } from '../../api/requests';
import { formatDateTime } from '../../lib/format';
import { REQUEST_STATUS } from '../../constants';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import CancelRequestModal from './CancelRequestModal';
import { CategoryIcon, UrgencyLabel } from './RequestBits';
import { categoryLabel } from './requestOptions';

// Mockups 04 and 07: one request with its details and photos.
// Module 2 adds the status timeline and comments to this page.
export default function RequestDetail() {
  const { id } = useParams(); // from the URL /resident/requests/:id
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

  // Edit and cancel are only possible before the manager starts the review
  const canChange = request.status === REQUEST_STATUS.SUBMITTED;

  return (
    <div>
      <Link to="/resident/requests" className="text-sm font-semibold text-primary hover:underline">
        ← Back to My Requests
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Left: the request itself */}
        <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-muted-foreground">{request.code}</p>
              <h1 className="mt-1 text-xl font-bold sm:text-2xl">{request.title}</h1>
            </div>
            <StatusBadge status={request.status} />
          </div>

          <dl className="mt-6 grid gap-5 border-b border-line pb-6 text-sm sm:grid-cols-2">
            <Detail label="Category">
              <span className="flex items-center gap-2">
                <CategoryIcon category={request.category} />
                {categoryLabel(request.category)}
              </span>
            </Detail>
            <Detail label="Urgency">
              <UrgencyLabel urgency={request.urgency} />
            </Detail>
            <Detail label="Property / Unit">
              <span className="flex items-center gap-2">
                <MapPin className="size-4 text-muted-foreground" />
                {request.property.name} · Unit {request.unit.unitNo}
              </span>
            </Detail>
            <Detail label="Submitted">{formatDateTime(request.createdAt)}</Detail>
          </dl>

          <h2 className="mt-6 text-sm font-semibold">Description</h2>
          {/* whitespace-pre-line keeps the line breaks the resident typed */}
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-2">{request.description}</p>

          {request.photos.length > 0 && (
            <>
              <h2 className="mt-6 text-sm font-semibold">Photos ({request.photos.length})</h2>
              <div className="mt-2 flex flex-wrap gap-3">
                {request.photos.map((photo) => (
                  // Opens the full-size photo in a new tab
                  <a key={photo.publicId} href={photo.url} target="_blank" rel="noreferrer">
                    <img src={photo.url} alt="Request photo" className="size-28 rounded-lg border border-line object-cover hover:opacity-90" />
                  </a>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Right: what the resident can do now */}
        <aside className="space-y-4">
          {canChange ? (
            <div className="rounded-xl border border-line bg-surface p-5">
              <h2 className="font-semibold">Actions</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                This request hasn't been reviewed yet, so you can still change it.
              </p>
              <div className="mt-4 space-y-2">
                <Button variant="secondary" className="w-full" onClick={() => navigate(`/resident/requests/${id}/edit`)}>
                  <Pencil /> Edit request
                </Button>
                <Button
                  variant="secondary"
                  className="w-full border-danger/40 text-danger hover:bg-danger-soft hover:text-danger"
                  onClick={() => setShowCancel(true)}
                >
                  <Trash2 /> Cancel request
                </Button>
              </div>
            </div>
          ) : request.status === REQUEST_STATUS.CANCELLED ? (
            <div className="rounded-xl border border-line bg-surface p-5">
              <h2 className="font-semibold">Cancelled</h2>
              <p className="mt-1 text-sm text-muted-foreground">Reason: {request.cancelReason}</p>
            </div>
          ) : (
            <div className="rounded-xl border border-line bg-surface p-5">
              <h2 className="font-semibold">Being handled</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Your manager has started on this request, so it can no longer be edited or cancelled.
              </p>
            </div>
          )}
        </aside>
      </div>

      {canChange && (
        <CancelRequestModal
          request={request}
          open={showCancel}
          onClose={() => setShowCancel(false)}
          onCancelled={(updated) => {
            setShowCancel(false);
            setRequest(updated); // the page now shows "Cancelled"
          }}
        />
      )}
    </div>
  );
}

// One label + value pair in the details grid
function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-medium">{children}</dd>
    </div>
  );
}
