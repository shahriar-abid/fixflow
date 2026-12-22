import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { CalendarClock, Check, CircleCheck, Clock3, MapPin, MessagesSquare, StickyNote, UserPlus, UserRound } from 'lucide-react';

import { assignTechnician, declineJob, getVendorJobs, getVendorTechnicians, scheduleVisit } from '../../api/dispatch';
import { REQUEST_STATUS } from '../../constants';
import { formatDateTime } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import PageHeader from '../../components/PageHeader';
import Select from '../../components/Select';
import StatusBadge from '../../components/StatusBadge';
import Tabs from '../../components/Tabs';
import Textarea from '../../components/Textarea';
import { PriorityLabel } from '../requests/RequestBits';
import { placeLabel } from '../requests/requestOptions';
import VisitPanel, { formatVisit, localTime } from './VisitPanel';

const TABS = [
  { value: 'all', label: 'All' },
  { value: REQUEST_STATUS.VENDOR_REQUESTED, label: 'To assign' },
  { value: REQUEST_STATUS.INSPECTION_SCHEDULED, label: 'Inspections' },
  { value: REQUEST_STATUS.REPAIR_SCHEDULED, label: 'Repairs' },
];

function visitDuration(start, end) {
  const minutes = (new Date(end) - new Date(start)) / 60000;
  if (!Number.isFinite(minutes) || minutes <= 0) return '';
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return [hours && `${hours} hr`, remainder && `${remainder} min`].filter(Boolean).join(' ');
}

// vendor: jobs the manager sent, and assigning one of its technicians
export default function VendorJobs() {
  const [jobs, setJobs] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [tab, setTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [job, setJob] = useState(null);
  const [kind, setKind] = useState('inspection');
  const [suggestion, setSuggestion] = useState(null);
  const [technician, setTechnician] = useState('');
  const [at, setAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [declining, setDeclining] = useState(null); // the job being declined
  const [reason, setReason] = useState('');

  async function load() {
    try {
      const jobsRes = await getVendorJobs();
      const techniciansRes = await getVendorTechnicians();
      setJobs(jobsRes.data);
      setTechnicians(techniciansRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openForm(selectedJob, visitKind = 'inspection', proposed = null) {
    const visit = selectedJob[`${visitKind}Visit`];
    const start = proposed?.wantAt || visit?.at;
    const duration = visit?.at ? new Date(visit.endAt) - new Date(visit.at) : 0;
    setJob(selectedJob);
    setKind(visitKind);
    setSuggestion(proposed);
    setTechnician(selectedJob.technician?._id || '');
    setAt(localTime(start));
    setEndAt(start ? localTime(new Date(start).getTime() + duration) : '');
    setErrors({});
  }

  async function handleSchedule(e) {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const slot = { at: new Date(at).toISOString(), endAt: new Date(endAt).toISOString() };
      const res = assigning
        ? await assignTechnician(job._id, { technician, ...slot })
        : await scheduleVisit(job._id, kind, slot);
      toast.success(res.message);
      setJob(null);
      load();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  function openDecline(selectedJob) {
    setDeclining(selectedJob);
    setReason('');
    setErrors({});
  }

  async function handleDecline(e) {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const res = await declineJob(declining._id, reason);
      toast.success(res.message);
      setDeclining(null);
      load();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load your jobs" text={error} />;

  const visible = tab === 'all' ? jobs : jobs.filter((item) => item.status === tab);
  const assigning = job?.status === REQUEST_STATUS.VENDOR_REQUESTED;
  const picked = technicians.find((item) => item._id === technician);
  const bookings = picked?.visits.filter((visit) => visit.code !== job?.code || visit.kind !== kind) || [];
  const invalidRange = Boolean(at && endAt && endAt <= at);
  const clash = !invalidRange && bookings.find((visit) => new Date(visit.at) < new Date(endAt) && new Date(at) < new Date(visit.endAt));
  const accepting = suggestion && at === localTime(suggestion.wantAt);
  const title = assigning ? 'Assign technician' : job?.[`${kind}Visit`]?.at ? `Reschedule ${kind}` : 'Schedule repair';
  const duration = visitDuration(at, endAt);

  return (
    <div>
      <PageHeader title="Jobs" subtitle="Assign technicians and manage inspection and repair visits." />

      {jobs.length === 0 && <EmptyState title="No jobs right now" text="New jobs appear here when a manager sends one." />}
      {jobs.length > 0 && <Tabs tabs={TABS} value={tab} onChange={setTab} />}
      {jobs.length > 0 && visible.length === 0 && <EmptyState title="Nothing here" text="No job is in this step right now." />}

      <div className="grid gap-4 lg:grid-cols-2">
        {visible.map((item) => (
          <article key={item._id} className="box flex min-w-0 flex-col p-5 wrap-anywhere sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-ink-3 sm:gap-3">
                <span className="font-mono">{item.code}</span>
                <span className="border-l pl-2 font-medium sm:pl-3">{item.category}</span>
              </div>
              <StatusBadge status={item.status} outlined />
            </div>
            <h2 className="mt-2 text-xl font-semibold text-pretty">{item.title}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
              <span className="flex items-start gap-1.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-ink-3" />
                {item.building.name} · {placeLabel(item)}
              </span>
              <PriorityLabel priority={item.priority} />
            </div>

            <p className="mt-4 text-ink-2">{item.description}</p>
            {item.preferredTech && (
              <p className="mt-4 rounded-lg bg-page px-4 py-3 text-sm">
                <span className="text-ink-3">Resident prefers: </span>
                {item.preferredTech}
              </p>
            )}
            {item.dispatchNote && (
              <div role="note" className="mt-4 flex items-start gap-2.5 rounded-lg border-l-4 border-progress bg-progress-soft px-4 py-3">
                <StickyNote className="mt-0.5 size-[18px] shrink-0 text-progress" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-progress">Manager's note</h3>
                  <p className="mt-1 leading-snug whitespace-pre-line text-ink">{item.dispatchNote}</p>
                </div>
              </div>
            )}

            <footer className="mt-auto pt-5">
              <div className="flex flex-wrap gap-3 border-t pt-4">
                <VisitPanel request={item} onSchedule={openForm} />
                {item.status === REQUEST_STATUS.VENDOR_REQUESTED && (
                  <div className="flex w-full flex-wrap gap-3">
                    <Button className="grow cursor-pointer" onClick={() => openForm(item)}>
                      <UserPlus className="size-4" /> Assign technician
                    </Button>
                    <Button variant="secondary" className="grow cursor-pointer border border-ink-2" onClick={() => openDecline(item)}>
                      Decline job
                    </Button>
                  </div>
                )}
                <Link
                  to={`/vendor/requests/${item._id}`}
                  className="inline-flex min-h-11 grow basis-52 items-center justify-center gap-2 rounded-button border border-ink-2 px-3 text-[15px] font-semibold whitespace-nowrap text-ink transition-colors hover:bg-muted"
                >
                  <MessagesSquare className="size-[18px] shrink-0" /> Timeline and comments
                </Link>
              </div>
            </footer>
          </article>
        ))}
      </div>

      <Modal
        wide
        open={job !== null}
        onClose={() => setJob(null)}
        icon={<CalendarClock className="size-9 shrink-0 rounded-lg bg-progress-soft p-2 text-progress sm:size-11 sm:p-2.5" />}
        title={title}
        description={job && <><span className="mono">{job.code}</span> · {job.title}</>}
      >
        <form onSubmit={handleSchedule} className="space-y-4 sm:space-y-5">
          {assigning && (
            <Select
              label="Technician"
              name="technician"
              required
              value={technician}
              onChange={(e) => setTechnician(e.target.value)}
              placeholder="Select a technician"
              options={technicians.map((item) => ({ value: item._id, label: `${item.name} (${item.skills.join(', ') || 'no skills listed'})` }))}
              error={errors.technician}
            />
          )}

          {(!assigning || picked) && (
            <div className="rounded-lg bg-page px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {!assigning && (
                  <div className="flex min-w-0 items-center gap-3">
                    <UserRound className="size-9 shrink-0 rounded-full border bg-surface p-2 text-ink-2" />
                    <div>
                      <p className="text-xs text-ink-3">Technician</p>
                      <p className="text-base font-semibold wrap-anywhere">{job?.technician?.name}</p>
                    </div>
                  </div>
                )}
                {bookings.length > 0 && (
                  <span className="font-medium">{bookings.length} other {bookings.length === 1 ? 'booking' : 'bookings'}</span>
                )}
                {picked && bookings.length === 0 && (
                  <span className="flex items-center gap-1.5 font-medium text-progress">
                    <CircleCheck className="size-4" /> No other bookings
                  </span>
                )}
              </div>
              {bookings.length > 0 && (
                <ul className="mt-3 max-h-28 divide-y overflow-y-auto border-t">
                  {bookings.map((visit) => (
                    <li key={`${visit.code}-${visit.kind}`} className={`flex flex-wrap justify-between gap-x-2 py-2 last:pb-0 ${visit === clash ? 'font-semibold text-danger' : 'text-ink-2'}`}>
                      <span>{formatVisit(visit)}</span>
                      <span className="capitalize">{visit.kind} · {visit.code}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {suggestion && (
            <div className="rounded-lg bg-warning-soft p-3 text-sm">
              <p className="font-medium">Suggested start: {formatDateTime(suggestion.wantAt)}</p>
              <p>Accept this time or enter a different slot below.</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <Input label={assigning ? 'Inspection start' : 'Start'} name="at" type="datetime-local" required min={localTime(Date.now())} value={at} onChange={(e) => setAt(e.target.value)} error={errors.at} />
            <Input label="End" name="endAt" type="datetime-local" required min={at} value={endAt} onChange={(e) => setEndAt(e.target.value)} error={errors.endAt} />
          </div>
          {invalidRange && <p role="alert" className="text-sm text-danger">End time must be after start time.</p>}
          {clash && <p role="alert" className="text-sm text-danger">This time overlaps with {clash.code}. Choose another slot.</p>}

          <div className="flex flex-wrap items-center gap-3 border-t pt-4 sm:pt-5">
            {duration && (
              <span className="flex items-center gap-2 text-sm font-medium text-ink-2">
                <Clock3 className="size-4 text-progress" /> {duration} visit
              </span>
            )}
            <div className="ml-auto flex w-full flex-wrap-reverse gap-2 sm:w-auto">
              <Button type="button" variant="secondary" className="grow cursor-pointer" onClick={() => setJob(null)}>Cancel</Button>
              <Button type="submit" className="grow cursor-pointer" loading={saving} disabled={Boolean(clash) || invalidRange}>
                {!saving && <Check className="size-[18px]" />}
                {assigning ? 'Assign' : accepting ? 'Accept suggestion' : 'Save visit'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal open={declining !== null} onClose={() => setDeclining(null)} title="Decline this job?" description={declining ? `${declining.code}: ${declining.title}. It goes back to the manager, who will ask another vendor.` : ''}>
        <form onSubmit={handleDecline} noValidate className="space-y-4">
          <Textarea label="Reason for the manager" name="reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} error={errors.reason} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setDeclining(null)}>
              Keep job
            </Button>
            <Button type="submit" variant="danger" loading={saving}>
              Decline job
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
