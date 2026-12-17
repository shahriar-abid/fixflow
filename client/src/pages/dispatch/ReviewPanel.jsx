import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { getAssets } from '../../api/assets';
import { approveRequest, rejectRequest } from '../../api/dispatch';
import { PRIORITIES } from '../../constants';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Select from '../../components/Select';
import Textarea from '../../components/Textarea';

const BILL_TO_OPTIONS = [
  { value: 'occupant', label: 'The occupant (damage, small fixes)' },
  { value: 'owner', label: 'The flat owner (appliances, wear)' },
];

// shown while the request is Submitted: approve it or reject it
// onDone: reload the request after an action
export default function ReviewPanel({ request, onDone }) {
  const [priority, setPriority] = useState(request.priority);
  const [billTo, setBillTo] = useState(request.billTo);
  const [asset, setAsset] = useState(request.preventiveDue ? request.asset?._id || '' : '');
  const [reason, setReason] = useState('');
  const [assets, setAssets] = useState([]);
  const [errors, setErrors] = useState({});
  const [working, setWorking] = useState(false);

  const isCommon = request.scope === 'common';

  // only the assets that can belong to this request:
  // common-area assets for a common-area request, the flat's own for an in-flat one
  useEffect(() => {
    getAssets()
      .then((res) => {
        const matching = res.data.filter((item) => {
          if (item.status === 'Retired') return false;
          if (isCommon) return item.flat === null;
          return item.flat !== null && item.flat._id === request.flat._id;
        });
        setAssets(matching);
      })
      .catch(() => setAssets([]));
  }, [request._id]);

  async function handleApprove() {
    setErrors({});
    setWorking(true);
    try {
      const res = await approveRequest(request._id, { priority, billTo, asset });
      toast.success(res.message);
      onDone();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setWorking(false);
    }
  }

  async function handleReject() {
    setErrors({});
    setWorking(true);
    try {
      const res = await rejectRequest(request._id, reason);
      toast.success(res.message);
      onDone();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Approve</h2>
      <Select
        label="Priority"
        name="priority"
        value={priority}
        onChange={(e) => setPriority(e.target.value)}
        options={PRIORITIES.map((p) => ({ value: p, label: p }))}
        error={errors.priority}
      />
      {isCommon ? (
        <p className="text-sm text-ink-3">A common-area repair is paid from the building fund.</p>
      ) : (
        <Select label="Who pays" name="billTo" value={billTo} onChange={(e) => setBillTo(e.target.value)} options={BILL_TO_OPTIONS} error={errors.billTo} />
      )}
      <Select
        label={request.preventiveDue ? 'Scheduled asset' : 'Linked asset (optional)'}
        disabled={Boolean(request.preventiveDue)}
        name="asset"
        value={asset}
        onChange={(e) => setAsset(e.target.value)}
        placeholder="No asset"
        options={assets.map((item) => ({ value: item._id, label: `${item.code} ${item.name}` }))}
        error={errors.asset}
      />
      <Button className="w-full" loading={working} onClick={handleApprove}>
        Approve request
      </Button>

      <h2 className="border-t border-line pt-6 text-xl font-semibold">Or reject</h2>
      <Textarea
        label="Reason the resident will see"
        name="reason"
        rows={3}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        error={errors.reason}
      />
      <Button variant="danger" className="w-full" loading={working} onClick={handleReject}>
        Reject request
      </Button>
    </div>
  );
}
