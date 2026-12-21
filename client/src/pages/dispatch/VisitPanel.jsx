import { useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarClock, CalendarPlus, Search, Wrench } from 'lucide-react';

import { requestReschedule } from '../../api/dispatch';
import { REQUEST_STATUS, RESCHEDULE_STATUSES } from '../../constants';
import { formatDateTime } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Textarea from '../../components/Textarea';

const [PENDING, ACCEPTED, CHANGED] = RESCHEDULE_STATUSES;

export function localTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function formatVisit({ at, endAt }) {
  const end = new Date(endAt);
  const sameDay = new Date(at).toDateString() === end.toDateString();
  const time = end.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
  return `${formatDateTime(at)} – ${sameDay ? time : formatDateTime(end)}`;
}

export default function VisitPanel({ request, onSchedule, onRequested }) {
  const [open, setOpen] = useState(false);
  const [wantAt, setWantAt] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const inspection = request.status === REQUEST_STATUS.INSPECTION_SCHEDULED;
  if (!inspection && request.status !== REQUEST_STATUS.REPAIR_SCHEDULED) return null;

  const kind = inspection ? 'inspection' : 'repair';
  const visit = request[`${kind}Visit`];
  const suggestion = request.reschedule?.kind === kind ? request.reschedule : null;
  const pending = suggestion?.status === PENDING;
  const upcoming = new Date(visit?.at) > new Date();

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const res = await requestReschedule(request._id, kind, { wantAt: new Date(wantAt).toISOString(), reason });
      onRequested(res.data);
      setOpen(false);
      toast.success(res.message);
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={onSchedule ? 'contents' : 'mt-3 space-y-3 border-t border-line pt-3 text-sm'}>
      <div className={onSchedule ? 'flex w-full items-center gap-2 text-sm text-pretty sm:gap-3' : ''}>
        {onSchedule && (
          <span className={`grid size-9 shrink-0 place-items-center rounded-lg sm:size-10 ${inspection ? 'bg-warning-soft text-warning' : 'bg-progress-soft text-progress'}`}>
            {inspection ? <Search className="size-5" /> : <Wrench className="size-5" />}
          </span>
        )}
        <div>
          <p className="font-semibold">{inspection ? 'Inspection' : 'Repair'} visit{onSchedule && request.technician && ` · ${request.technician.name}`}</p>
          <p className="mt-1 text-ink-2">{visit?.at ? formatVisit(visit) : 'Awaiting a visit time'}</p>
        </div>
      </div>
      {pending && (
        <div className="w-full rounded-lg bg-warning-soft p-3 text-sm">
          <p className="font-medium">{onSchedule ? 'Resident requested a change' : 'Waiting for the vendor'}</p>
          <p>Suggested start: {formatDateTime(suggestion.wantAt)}</p>
          {onSchedule && <p className="break-words">Reason: {suggestion.reason}</p>}
        </div>
      )}
      {onSchedule ? (
        <Button className="grow basis-48 cursor-pointer text-[15px] whitespace-nowrap" onClick={() => onSchedule(request, kind, pending ? suggestion : null)}>
          {visit?.at ? <CalendarClock className="size-[18px] shrink-0" /> : <CalendarPlus className="size-[18px] shrink-0" />}
          {pending ? 'Review suggestion' : visit?.at ? 'Reschedule visit' : 'Schedule repair'}
        </Button>
      ) : (
        <>
          {suggestion?.status === ACCEPTED && <p className="text-success">The vendor accepted your suggestion.</p>}
          {suggestion?.status === CHANGED && <p>The vendor chose a different time.</p>}
          {upcoming && !pending && (
            <Button variant="secondary" className="w-full" onClick={() => setOpen(true)}>Request reschedule</Button>
          )}
          <Modal open={open} onClose={() => setOpen(false)} title={`Reschedule ${kind}`} description="Your current visit stays booked until the vendor confirms a new time.">
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input label="Suggested start" name="wantAt" type="datetime-local" required min={localTime(Date.now())} value={wantAt} onChange={(e) => setWantAt(e.target.value)} error={errors.wantAt} />
              <Textarea label="Reason" name="reason" required rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} error={errors.reason} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" loading={saving}>Send request</Button>
              </div>
            </form>
          </Modal>
        </>
      )}
    </div>
  );
}
