import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { sendToVendor } from '../../api/dispatch';
import { getVendors } from '../../api/vendors';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Select from '../../components/Select';
import Textarea from '../../components/Textarea';
import WarrantyHint from './WarrantyHint';

// the note starts with the resident's preferred technician, the manager can change it
function startingNote(request) {
  if (!request.preferredTech) return '';
  return `Resident prefers: ${request.preferredTech}. Send him if he is free, otherwise anyone.`;
}

// "CoolAir Solutions · ★ 4.3 · 2 technicians"
function vendorLabel(vendor) {
  const rating = vendor.rating.count > 0 ? `★ ${vendor.rating.average}` : 'no ratings yet';
  return `${vendor.name} · ${rating} · ${vendor.technicians.length} technician(s)`;
}

// shown while the request is Approved: pick a vendor and send the job
export default function SendPanel({ request, onDone }) {
  const [vendors, setVendors] = useState([]);
  const [vendor, setVendor] = useState('');
  const [note, setNote] = useState(startingNote(request));
  const [errors, setErrors] = useState({});
  const [working, setWorking] = useState(false);

  // vendors that offer this category. "Other" matches no service, so every vendor is listed.
  useEffect(() => {
    getVendors()
      .then((res) => {
        const matching = res.data.filter((item) => request.category === 'Other' || item.services.includes(request.category));
        setVendors(matching);
      })
      .catch((err) => toast.error(err.message));
  }, [request._id]);

  async function handleSend() {
    setErrors({});
    setWorking(true);
    try {
      const res = await sendToVendor(request._id, { vendor, note });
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
      <h2 className="text-xl font-semibold">Send to a vendor</h2>
      <p className="text-sm text-ink-3">Vendors that offer {request.category}. The vendor chooses the technician.</p>
      {request.asset && <WarrantyHint assetId={request.asset._id} />}
      <Select
        label="Vendor"
        name="vendor"
        value={vendor}
        onChange={(e) => setVendor(e.target.value)}
        placeholder={vendors.length > 0 ? 'Select a vendor' : 'No vendor offers this service'}
        options={vendors.map((item) => ({ value: item._id, label: vendorLabel(item) }))}
        error={errors.vendor}
      />
      <Textarea label="Note for the vendor" name="note" rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} error={errors.note} />
      <Button className="w-full" loading={working} onClick={handleSend}>
        Send job
      </Button>
    </div>
  );
}
