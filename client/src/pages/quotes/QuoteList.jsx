import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { getQuotes } from '../../api/quotes';
import { HOME_PATH } from '../../constants';
import { formatDate } from '../../lib/format';
import EmptyState from '../../components/EmptyState';
import ListRow from '../../components/ListRow';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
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
      <PageHeader title="Quotes" subtitle="Open a quote to see every offer for that job side by side." />

      {quotes.length === 0 && <EmptyState title="No quotes yet" text="A quote appears here after a technician inspects a job." />}

      {quotes.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
          {quotes.map((quote) => (
            // /manager/quotes/:requestId, /resident/quotes/:requestId ...
            <ListRow
              key={quote._id}
              to={`${HOME_PATH[user.role]}/quotes/${quote.request._id}`}
              icon={FileText}
              code={`${quote.code} · ${quote.request.code}`}
              title={quote.request.title}
              meta={`${quote.vendor.name} · ${quote.technician.name} · ${formatDate(quote.createdAt)}`}
              right={
                <>
                  <span className="text-lg font-bold">{taka(currentAmount(quote))}</span>
                  <QuoteStatusBadge status={quote.status} />
                </>
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}
