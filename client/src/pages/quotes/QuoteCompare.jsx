import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { getRequestQuotes, takeOverRequest } from '../../api/quotes';
import { HOME_PATH } from '../../constants';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import QuoteCard from './QuoteCard';

// every quote of one job, side by side
export default function QuoteCompare() {
  const { requestId } = useParams();
  const { user } = useAuth();

  const [data, setData] = useState(null); // { request, quotes, canDecide, canTakeOver }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    getRequestQuotes(requestId)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [requestId]);

  async function handleTakeOver() {
    if (!window.confirm('Take over this job? You will answer the quote instead of the resident.')) return;
    try {
      const res = await takeOverRequest(requestId);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not open these quotes" text={error} />;

  const { request, quotes, canDecide, canTakeOver } = data;
  const isVendorSide = user.role === 'vendor' || user.role === 'technician';
  const place = request.scope === 'common' ? `Common area: ${request.area}` : `Flat ${request.flat.no}`;

  return (
    <div>
      <Link to={`${HOME_PATH[user.role]}/quotes`} className="text-sm font-semibold text-primary hover:underline">
        ← Back to Quotes
      </Link>

      <div className="mb-6 mt-3 flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-ink-3">{request.code}</p>
          <h1 className="text-xl font-bold sm:text-2xl">{request.title}</h1>
          <p className="mt-1 text-sm text-ink-3">
            {request.building.name} · {place} · reported by {request.reportedBy.name}
          </p>
        </div>
        <StatusBadge status={request.status} />
      </div>

      {!canDecide && !isVendorSide && (
        <div className="mb-4 flex flex-col gap-3 rounded-lg bg-primary-soft p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>
            {request.handler === 'payer' ? 'The resident is handling this quote.' : 'The manager is handling this quote.'} You can read it here.
          </p>
          {canTakeOver && (
            <Button variant="secondary" size="sm" onClick={handleTakeOver}>
              Take over
            </Button>
          )}
        </div>
      )}

      {quotes.some((quote) => quote.status === 'Accepted') && (
        <p className="mb-4">
          <Link to={`${HOME_PATH[user.role]}/costs/${request._id}`} className="text-sm font-semibold text-primary hover:underline">
            See job costs →
          </Link>
        </p>
      )}

      {quotes.length === 0 && <EmptyState title="No quotes for this job yet" />}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {quotes.map((quote) => (
          <QuoteCard key={quote._id} quote={quote} canDecide={canDecide} canRevise={isVendorSide} onChanged={load} />
        ))}
      </div>
    </div>
  );
}
