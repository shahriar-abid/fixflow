import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import { getQuotes } from '../../api/quotes';
import { HOME_PATH } from '../../constants';
import { formatDate } from '../../lib/format';
import EmptyState from '../../components/EmptyState';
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
        <div className="overflow-hidden box">
          <table className="list-table">
            <thead>
              <tr>
                <th className="hidden sm:table-cell">Code</th>
                <th>Request</th>
                <th className="hidden md:table-cell">Vendor</th>
                <th className="hidden sm:table-cell">Posted</th>
                <th>Status</th>
                <th className="text-right">Price</th>
              </tr>
            </thead>
            <tbody>
              {quotes.map((quote) => (
                // /manager/quotes/:requestId, /resident/quotes/:requestId ...
                <tr key={quote._id}>
                  <td className="mono hidden text-ink-3 sm:table-cell">{quote.code}</td>
                  <td>
                    <Link to={`${HOME_PATH[user.role]}/quotes/${quote.request._id}`} className="font-semibold hover:text-primary">{quote.request.title}</Link>
                    <p className="mono text-ink-3">{quote.request.code}</p>
                  </td>
                  <td className="hidden md:table-cell">{quote.vendor.name}<p className="text-xs text-ink-3">{quote.technician.name}</p></td>
                  <td className="mono hidden text-ink-3 sm:table-cell">{formatDate(quote.createdAt)}</td>
                  <td><QuoteStatusBadge status={quote.status} /></td>
                  <td className="mono text-right">{taka(currentAmount(quote))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
