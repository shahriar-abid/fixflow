import { useState } from 'react';
import toast from 'react-hot-toast';
import { Bell, RotateCcw } from 'lucide-react';

import { remindResident, sendBackRequest } from '../../api/requests';
import { REQUEST_STATUS } from '../../constants';
import { formatDateTime } from '../../lib/format';
import Button from '../../components/Button';
import Textarea from '../../components/Textarea';

// the manager's buttons after the repair: send a reopened job back, remind the resident
export default function ManagerCloseActions({ request, onDone }) {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSendBack() {
    setSaving(true);
    try {
      const res = await sendBackRequest(request._id, note.trim());
      toast.success(res.message);
      setNote('');
      onDone();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemind() {
    setSaving(true);
    try {
      const res = await remindResident(request._id);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (request.status === REQUEST_STATUS.REOPENED) {
    return (
      <div className="mt-5 border-t border-line pt-5">
        <h3 className="font-semibold text-warning">Reopened by the resident</h3>
        {request.reopen && (
          <>
            <p className="mt-1 text-sm text-ink-2">{request.reopen.reason}</p>
            <p className="mt-1 text-xs text-ink-3"><span className="mono">{formatDateTime(request.reopen.at)}</span></p>
          </>
        )}
        <Textarea
          className="mt-3"
          label="Note (optional)"
          name="note"
          rows={2}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button className="mt-3 w-full" onClick={handleSendBack} loading={saving}>
          <RotateCcw className="size-4" /> Send back to Approved
        </Button>
      </div>
    );
  }

  if (request.status === REQUEST_STATUS.PENDING_VERIFICATION) {
    return (
      <div className="mt-5 border-t border-line pt-5">
        <p className="text-sm text-ink-3">Waiting for the resident to confirm the repair.</p>
        <Button variant="secondary" className="mt-3 w-full" onClick={handleRemind} loading={saving}>
          <Bell className="size-4" /> Remind resident
        </Button>
      </div>
    );
  }

  return null;
}
