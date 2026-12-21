import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { getRequestQuotes } from '../../api/quotes';
import QuoteCard from '../quotes/QuoteCard';

// the quotes of one request, the same cards as on the Quotes page
export default function RequestQuotes({ requestId, onChanged }) {
  const [quotes, setQuotes] = useState([]);
  const [canDecide, setCanDecide] = useState(false);

  function load() {
    getRequestQuotes(requestId)
      .then((res) => {
        setQuotes(res.data.quotes);
        setCanDecide(res.data.canDecide);
      })
      .catch((err) => toast.error(err.message));
  }

  useEffect(() => {
    load();
  }, [requestId]);

  // accepting or rejecting also changes the request's status
  function handleChanged() {
    load();
    onChanged();
  }

  if (quotes.length === 0) return null;

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Quotes</h2>
      {quotes.map((quote) => (
        <QuoteCard key={quote._id} quote={quote} canDecide={canDecide} onChanged={handleChanged} />
      ))}
    </section>
  );
}
