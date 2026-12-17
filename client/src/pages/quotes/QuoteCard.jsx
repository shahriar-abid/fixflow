import { useState } from 'react';
import toast from 'react-hot-toast';

import { acceptQuote, counterQuote, rejectQuote, reviseQuote } from '../../api/quotes';
import { formatDateTime } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { QuoteStatusBadge, currentAmount, taka } from './quoteBits';

// One quote in the side by side view.
// canDecide: the viewer handles this job (accept, reject, counter-offer)
// canRevise: the viewer is the quote's vendor or technician
// onChanged: reload the page after an action
export default function QuoteCard({ quote, canDecide, canRevise, onChanged }) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});
  const [working, setWorking] = useState(false);

  const isOpen = quote.status === 'Pending' || quote.status === 'Countered';

  // action is a function that calls the API
  async function run(action) {
    setErrors({});
    setWorking(true);
    try {
      const res = await action();
      toast.success(res.message);
      setAmount('');
      setNote('');
      onChanged();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setWorking(false);
    }
  }

  function handleReject(reason) {
    const fee = quote.visitFee > 0 ? ` The visit fee of ${taka(quote.visitFee)} is still paid.` : '';
    if (window.confirm(`Reject this quote?${fee}`)) run(() => rejectQuote(quote._id, reason));
  }

  return (
    <div className="rounded-xl bg-surface p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs text-ink-3">{quote.code}</p>
          <h2 className="text-lg font-semibold">{quote.vendor.name}</h2>
          <p className="text-sm text-ink-3">Technician: {quote.technician.name}</p>
        </div>
        <QuoteStatusBadge status={quote.status} />
      </div>

      {/* the price people compare, shown big */}
      <p className="mt-6 text-4xl font-bold">{taka(currentAmount(quote))}</p>
      <p className="text-sm text-ink-3">Current price</p>

      <p className="mt-5 text-ink-2">{quote.diagnosis}</p>

      <dl className="mt-5 space-y-2 rounded-xl bg-page p-4 text-sm">
        <Row label="Visit fee" value={taka(quote.visitFee)} />
        <Row label="Labour" value={taka(quote.labour)} />
        <Row label="Parts" value={taka(quote.parts)} />
      </dl>

      <h3 className="mt-5 text-sm font-semibold">Offers</h3>
      <ol className="mt-2 space-y-2 text-sm">
        {quote.offers.map((offer) => (
          <li key={offer._id}>
            <span className="font-medium">{taka(offer.amount)}</span> by {offer.by.name}
            <span className="block text-xs text-ink-3">
              {formatDateTime(offer.at)}
              {offer.note ? ` · ${offer.note}` : ''}
            </span>
          </li>
        ))}
      </ol>

      {/* the handler answers a Pending quote; a Countered one waits for the vendor */}
      {canDecide && quote.status === 'Pending' && (
        <div className="mt-4 space-y-3 border-t border-line pt-5">
          <div className="flex gap-2">
            <Button className="flex-1" loading={working} onClick={() => run(() => acceptQuote(quote._id))}>
              Accept
            </Button>
            <Button variant="danger" className="flex-1" loading={working} onClick={() => handleReject(note)}>
              Reject
            </Button>
          </div>
          <Input label="Counter-offer (taka)" name={`amount-${quote._id}`} type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} error={errors.amount} />
          <Input label="Note" name={`note-${quote._id}`} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} error={errors.note} />
          <Button variant="secondary" className="w-full" loading={working} onClick={() => run(() => counterQuote(quote._id, { amount, note }))}>
            Send counter-offer
          </Button>
        </div>
      )}
      {canDecide && quote.status === 'Countered' && (
        <div className="mt-4 space-y-2 border-t border-line pt-5">
          <p className="text-sm text-ink-3">Waiting for the vendor to answer your counter-offer. You can still reject.</p>
          <Button variant="danger" className="w-full" loading={working} onClick={() => handleReject('')}>
            Reject
          </Button>
        </div>
      )}

      {canRevise && isOpen && (
        <div className="mt-4 space-y-3 border-t border-line pt-5">
          <Input label="New price (taka)" name={`amount-${quote._id}`} type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} error={errors.amount} />
          <Input label="Note" name={`note-${quote._id}`} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} error={errors.note} />
          <Button className="w-full" loading={working} onClick={() => run(() => reviseQuote(quote._id, { amount, note }))}>
            Revise quote
          </Button>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between">
      <dt className="text-ink-3">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
