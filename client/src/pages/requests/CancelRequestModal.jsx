import { useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';

import { cancelRequest } from '../../api/requests';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import Textarea from '../../components/Textarea';
import { CANCEL_REASONS } from './requestOptions';

// onCancelled gets the updated request so the detail page can show it
export default function CancelRequestModal({ request, open, onClose, onCancelled }) {
  const [choice, setChoice] = useState('');
  const [otherText, setOtherText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // "Other" sends the typed text instead of the option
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
          <Textarea
            label="Tell us why"
            name="otherReason"
            rows={3}
            maxLength={500}
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            error={error}
          />
        )}
      </div>
    </Modal>
  );
}
