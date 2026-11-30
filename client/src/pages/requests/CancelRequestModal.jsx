import { useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';

import { cancelRequest } from '../../api/requests';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CANCEL_REASONS } from './requestOptions';

// Mockup 06: "Cancel this request?" pop-up on the detail page.
// The resident must pick a reason (or type one under "Other").
// onCancelled(updatedRequest) lets the detail page show the new status.
export default function CancelRequestModal({ request, open, onClose, onCancelled }) {
  const [choice, setChoice] = useState('');
  const [otherText, setOtherText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // The reason sent to the server: the picked option, or the typed text for "Other"
  const reason = choice === 'Other' ? otherText.trim() : choice;

  async function handleConfirm() {
    if (!reason) {
      setError('Please give a reason for cancelling');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const res = await cancelRequest(request._id, reason);
      toast.success(res.message);
      onCancelled(res.data);
    } catch (err) {
      setError(toFieldErrors(err).reason || '');
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={
        <span className="flex size-10 items-center justify-center rounded-full bg-danger-soft text-danger">
          <Trash2 className="size-5" />
        </span>
      }
      title="Cancel this request?"
      description={`"${request.title}" (${request.code}) will be cancelled and your manager will be notified. This can't be undone.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Keep request
          </Button>
          <Button variant="danger" onClick={handleConfirm} loading={saving}>
            Yes, cancel request
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Select
          label="Reason *"
          name="reason"
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
          placeholder="Choose a reason"
          options={CANCEL_REASONS.map((r) => ({ value: r, label: r }))}
          error={choice === 'Other' ? '' : error}
        />
        {choice === 'Other' && (
          <div>
            <Label htmlFor="otherReason" className="mb-2 text-ink-2">Tell us why</Label>
            <Textarea
              id="otherReason"
              rows={3}
              maxLength={500}
              value={otherText}
              onChange={(e) => setOtherText(e.target.value)}
              aria-invalid={error ? true : undefined}
            />
            {error && <p className="mt-1 text-xs text-danger">{error}</p>}
          </div>
        )}
      </div>
    </Modal>
  );
}
