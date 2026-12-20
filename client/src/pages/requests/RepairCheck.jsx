import { useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';

import { confirmRepair, rateRepair } from '../../api/requests';
import { REOPEN_DAYS, REQUEST_STATUS } from '../../constants';
import { formatDateTime } from '../../lib/format';
import Button from '../../components/Button';
import Textarea from '../../components/Textarea';
import ReopenModal from './ReopenModal';
import StarPicker from './StarPicker';

const DAY_MS = 24 * 60 * 60 * 1000;

// same count as the server: whole days left, 0 when the time is over
function reopenDaysLeft(completedAt) {
  const deadline = new Date(completedAt).getTime() + REOPEN_DAYS * DAY_MS;
  const left = Math.ceil((deadline - Date.now()) / DAY_MS);
  return Math.max(left, 0);
}

// the resident's cards after the repair: check it, rate it, reopen it
export default function RepairCheck({ request, onUpdated }) {
  const [reopenTitle, setReopenTitle] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(false);

  const isPending = request.status === REQUEST_STATUS.PENDING_VERIFICATION;
  const isCompleted = request.status === REQUEST_STATUS.COMPLETED;
  const isReopened = request.status === REQUEST_STATUS.REOPENED;
  const isRated = Boolean(request.rating && request.rating.stars);

  let daysLeft = 0;
  if (isCompleted && request.completedAt) daysLeft = reopenDaysLeft(request.completedAt);

  // the note the technician left when they finished
  const lastEntry = request.statusHistory[request.statusHistory.length - 1];

  async function handleConfirm() {
    setConfirming(true);
    try {
      const res = await confirmRepair(request._id);
      toast.success(res.message);
      onUpdated(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setConfirming(false);
    }
  }

  async function handleRate() {
    if (!stars) {
      toast.error('Choose 1 to 5 stars');
      return;
    }
    setRating(true);
    try {
      const res = await rateRepair(request._id, stars, comment.trim());
      toast.success(res.message);
      onUpdated(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRating(false);
    }
  }

  if (!isPending && !isCompleted && !isReopened) return null;

  return (
    <div className="mt-5 space-y-4 border-t border-line pt-5">
      {isPending && (
        <div>
          <h2 className="font-semibold">Check the repair</h2>
          <p className="mt-1 text-sm text-ink-3">The technician says the work is done. Is it fixed?</p>
          {lastEntry.note && (
            <p className="mt-3 rounded-lg bg-page p-3 text-sm text-ink-2">
              “{lastEntry.note}”
              <span className="mt-1 block text-xs text-ink-3">
                {lastEntry.by ? lastEntry.by.name : ''} · <span className="mono">{formatDateTime(lastEntry.at)}</span>
              </span>
            </p>
          )}
          <div className="mt-4 space-y-2">
            <Button className="w-full" onClick={handleConfirm} loading={confirming}>
              <CheckCircle2 className="size-4" /> Yes, it's fixed
            </Button>
            <Button variant="secondary" className="w-full" onClick={() => setReopenTitle('Not fixed?')}>
              <XCircle className="size-4" /> Not fixed
            </Button>
          </div>
        </div>
      )}

      {isCompleted && !isRated && (
        <div>
          <h2 className="font-semibold">Rate this repair</h2>
          <p className="mt-1 text-sm text-ink-3">How did the vendor and technician do?</p>
          <div className="mt-3">
            <StarPicker value={stars} onChange={setStars} />
          </div>
          <Textarea
            className="mt-3"
            label="Comment (optional)"
            name="comment"
            rows={3}
            maxLength={500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <Button className="mt-3 w-full" onClick={handleRate} loading={rating}>
            Send rating
          </Button>
        </div>
      )}

      {isCompleted && isRated && (
        <div>
          <h2 className="font-semibold">Your rating</h2>
          <div className="mt-2">
            <StarPicker value={request.rating.stars} />
          </div>
          {request.rating.comment && <p className="mt-2 text-sm text-ink-2">{request.rating.comment}</p>}
        </div>
      )}

      {isCompleted && daysLeft > 0 && (
        <div>
          <p className="text-sm text-ink-3">
            Problem came back? You can reopen this for {daysLeft} more day{daysLeft > 1 ? 's' : ''}.
          </p>
          <Button variant="secondary" className="mt-2 w-full" onClick={() => setReopenTitle('Reopen this repair?')}>
            <RotateCcw className="size-4" /> Reopen
          </Button>
        </div>
      )}

      {isReopened && request.reopen && (
        <div>
          <h2 className="font-semibold text-warning">You reopened this</h2>
          <p className="mt-1 text-sm text-ink-2">{request.reopen.reason}</p>
          <p className="mt-1 text-xs text-ink-3">Your manager will send it to be fixed again.</p>
        </div>
      )}

      <ReopenModal
        request={request}
        open={reopenTitle !== ''}
        title={reopenTitle}
        onClose={() => setReopenTitle('')}
        onReopened={(updated) => {
          setReopenTitle('');
          onUpdated(updated);
        }}
      />
    </div>
  );
}
