import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import { getQuotes } from '../../api/quotes';
import { HOME_PATH } from '../../constants';
import { formatDate } from '../../lib/format';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import { QuoteStatusBadge, currentAmount, taka } from './quoteBits';

// the same page for manager, resident, vendor and technician:
// the server decides which quotes each one gets
export default function QuoteList() {
  const { user } = useAuth();

  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getQuotes()
      .then((res) => setQuotes(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load the quotes" text={error} />;

  return (
    <div>
      <h1 className="text-2xl font-bold">Quotes</h1>
      <p className="mb-6 mt-1 text-sm text-ink-3">Open a quote to see every offer for that job side by side.</p>

      {quotes.length === 0 && <EmptyState title="No quotes yet" text="A quote appears here after a technician inspects a job." />}

      {quotes.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {quotes.map((quote) => (
            <li key={quote._id}>
              {/* /manager/quotes/:requestId, /resident/quotes/:requestId ... */}
              <Link to={`${HOME_PATH[user.role]}/quotes/${quote.request._id}`} className="block p-4 hover:bg-page">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-ink-3">
                      {quote.code} · {quote.request.code}
                    </p>
                    <p className="truncate font-semibold">{quote.request.title}</p>
                    <p className="text-xs text-ink-3">
                      {quote.vendor.name} · {quote.technician.name} · {formatDate(quote.createdAt)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold">{taka(currentAmount(quote))}</p>
                    <QuoteStatusBadge status={quote.status} />
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
