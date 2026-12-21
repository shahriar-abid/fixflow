import { useState } from 'react';
import toast from 'react-hot-toast';
import { RotateCcw } from 'lucide-react';

import { reopenRequest } from '../../api/requests';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import Textarea from '../../components/Textarea';

// used for "Not fixed" (Pending Verification) and "Reopen" (Completed)
export default function ReopenModal({ request, open, title, onClose, onReopened }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleConfirm() {
    if (!reason.trim()) {
      setError('Please say what is still wrong');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const res = await reopenRequest(request._id, reason.trim());
      toast.success(res.message);
      setReason('');
      onReopened(res.data);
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
        <span className="flex size-10 items-center justify-center rounded-full bg-warning-soft text-warning">
          <RotateCcw className="size-5" />
        </span>
      }
      title={title}
      description={`${request.code} goes back to your manager, who will send it to be fixed again.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Go back
          </Button>
          <Button variant="danger" onClick={handleConfirm} loading={saving}>
            Reopen request
          </Button>
        </>
      }
    >
      <Textarea
        label="What is still wrong? *"
        name="reason"
        rows={3}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        error={error}
      />
    </Modal>
  );
}
