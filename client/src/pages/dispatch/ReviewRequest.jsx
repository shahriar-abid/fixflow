import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { getRequest } from '../../api/requests';
import { REQUEST_STATUS } from '../../constants';
import { formatDateTime } from '../../lib/format';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import ReviewPanel from './ReviewPanel';
import SendPanel from './SendPanel';
import ManagerCloseActions from '../requests/ManagerCloseActions';
import AiSuggestion from '../ai/AiSuggestion';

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
      <Link to="/manager/requests" className="text-sm font-semibold text-primary hover:underline">
        ← Back to Requests
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-ink-3">{request.code}</p>
              <h1 className="mt-1 text-xl font-bold sm:text-2xl">{request.title}</h1>
              <p className="mt-1 text-sm text-ink-3">
                {place} · {request.category} · {request.priority} · by {request.reportedBy.name}
                {request.reportedBy.phone ? ` (${request.reportedBy.phone})` : ''}
              </p>
            </div>
            <StatusBadge status={request.status} />
          </div>

          <p className="mt-4 whitespace-pre-line text-sm text-ink-2">{request.description}</p>
          {request.status === REQUEST_STATUS.SUBMITTED && <AiSuggestion request={request} onApplied={load} />}

          {request.preferredTech && (
            <p className="mt-4 text-sm">
              <span className="text-ink-3">Preferred technician: </span>
              {request.preferredTech}
            </p>
          )}
          <p className="mt-1 text-sm">
            <span className="text-ink-3">Quote handled by: </span>
            {request.handler === 'payer' ? 'the resident' : 'the manager'}
          </p>

          {request.photos.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {request.photos.map((photo) => (
                <a key={photo.publicId} href={photo.url} target="_blank" rel="noreferrer">
                  <img src={photo.url} alt="Request photo" className="size-24 rounded-lg border border-line object-cover" />
                </a>
              ))}
            </div>
          )}

          <Link to={`/manager/requests/${id}/activity`} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">Timeline and comments</Link>
          <h2 className="mt-6 text-sm font-semibold">History</h2>
          <ol className="mt-2 space-y-2 text-sm">
            {request.statusHistory.map((row) => (
              <li key={row._id}>
                <span className="font-medium">{row.status}</span>
                {row.by ? ` · ${row.by.name}` : ''}
                <span className="block text-xs text-ink-3">
                  {formatDateTime(row.at)}
                  {row.note ? ` · ${row.note}` : ''}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <aside className="rounded-xl border border-line bg-surface p-5 lg:self-start">
          {request.status === REQUEST_STATUS.SUBMITTED && <ReviewPanel key={request.updatedAt} request={request} onDone={load} />}
          {request.status === REQUEST_STATUS.APPROVED && <SendPanel request={request} onDone={load} />}
          {request.status !== REQUEST_STATUS.SUBMITTED && request.status !== REQUEST_STATUS.APPROVED && (
            <>
              <h2 className="font-semibold">{request.status}</h2>
              {request.status === REQUEST_STATUS.REJECTED && <p className="mt-1 text-sm text-ink-2">{request.rejectReason}</p>}
              {request.vendor && <p className="mt-2 text-sm">Vendor: {request.vendor.name}</p>}
              {request.technician && <p className="text-sm">Technician: {request.technician.name}</p>}
              {request.inspectionVisit && request.inspectionVisit.at && (
                <p className="text-sm">Inspection: {formatDateTime(request.inspectionVisit.at)}</p>
              )}
              <ManagerCloseActions request={request} onDone={load} />
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
