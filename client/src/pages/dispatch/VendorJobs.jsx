import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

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
import Textarea from '../../components/Textarea';
import VisitPanel, { formatVisit, localTime } from './VisitPanel';

// vendor: jobs the manager sent, and assigning one of its technicians
export default function VendorJobs() {
  const [jobs, setJobs] = useState([]);
  const [technicians, setTechnicians] = useState([]);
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

  const assigning = job?.status === REQUEST_STATUS.VENDOR_REQUESTED;
  const picked = technicians.find((item) => item._id === technician);
  const bookings = picked?.visits.filter((visit) => visit.code !== job?.code || visit.kind !== kind) || [];
  const invalidRange = Boolean(at && endAt && endAt <= at);
  const clash = !invalidRange && bookings.find((visit) => new Date(visit.at) < new Date(endAt) && new Date(at) < new Date(visit.endAt));
  const accepting = suggestion && at === localTime(suggestion.wantAt);
  const title = assigning ? 'Assign technician' : job?.[`${kind}Visit`]?.at ? `Reschedule ${kind}` : 'Schedule repair';

  return (
    <div>
      <PageHeader title="Jobs" subtitle="Assign technicians and manage inspection and repair visits." />

      {jobs.length === 0 && <EmptyState title="No jobs right now" text="New jobs appear here when a manager sends one." />}

      <div className="grid gap-4 lg:grid-cols-2">
        {jobs.map((item) => (
          <div key={item._id} className="flex flex-col rounded-xl bg-surface p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-xs text-ink-3">{item.code}</p>
                <p className="text-lg font-semibold">{item.title}</p>
              </div>
              <StatusBadge status={item.status} />
            </div>
            <p className="mt-1 text-sm text-ink-3">
              {item.building.name} · {item.scope === 'common' ? `Common area: ${item.area}` : `Flat ${item.flat.no}`} · {item.category} · {item.priority}
            </p>

            <p className="mt-4 text-ink-2">{item.description}</p>
            {(item.preferredTech || item.dispatchNote) && (
              <div className="mt-4 space-y-1 rounded-xl bg-page p-4 text-sm">
                {item.preferredTech && (
                  <p>
                    <span className="text-ink-3">Resident prefers: </span>
                    {item.preferredTech}
                  </p>
                )}
                {item.dispatchNote && (
                  <p>
                    <span className="text-ink-3">Manager's note: </span>
                    {item.dispatchNote}
                  </p>
                )}
              </div>
            )}
            <VisitPanel request={item} onSchedule={openForm} />

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
              {item.status === REQUEST_STATUS.VENDOR_REQUESTED && (
                <>
                  <Button onClick={() => openForm(item)}>Assign technician</Button>
                  <Button variant="secondary" onClick={() => openDecline(item)}>
                    Decline job
                  </Button>
                </>
              )}
              <Link to={`/vendor/requests/${item._id}`} className="ml-auto text-sm font-semibold text-ink-3 hover:text-ink">
                Timeline and comments
              </Link>
            </div>
          </div>
        ))}
      </div>

      <Modal open={job !== null} onClose={() => setJob(null)} title={title} description={job ? `${job.code}: ${job.title}` : ''}>
        <form onSubmit={handleSchedule} className="max-h-[70vh] space-y-4 overflow-y-auto">
          {assigning ? (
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
          ) : (
            <p className="text-sm">Technician: {job?.technician?.name}</p>
          )}

          {suggestion && (
            <div className="rounded-lg bg-warning-soft p-3 text-sm">
              <p className="font-medium">Suggested start: {formatDateTime(suggestion.wantAt)}</p>
              <p>Accept this time or enter a different slot below.</p>
            </div>
          )}

          {picked && (
            <div className="max-h-32 overflow-y-auto rounded-xl bg-page p-4 text-sm">
              <p className="font-medium">{picked.name}'s other bookings</p>
              {bookings.length === 0 && <p className="text-ink-3">No other visits booked.</p>}
              {bookings.map((visit) => (
                <p key={`${visit.code}-${visit.kind}`} className={visit === clash ? 'text-danger' : 'text-ink-2'}>
                  {formatVisit(visit)} · {visit.kind} · {visit.code}
                </p>
              ))}
            </div>
          )}

          <Input label={assigning ? 'Inspection start' : 'Start'} name="at" type="datetime-local" required min={localTime(Date.now())} value={at} onChange={(e) => setAt(e.target.value)} error={errors.at} />
          <Input label="End" name="endAt" type="datetime-local" required min={at} value={endAt} onChange={(e) => setEndAt(e.target.value)} error={errors.endAt} />
          {invalidRange && <p className="text-sm text-danger">End time must be after start time.</p>}
          {clash && <p className="text-sm text-danger">This time overlaps with {clash.code}. Choose another slot.</p>}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setJob(null)}>Cancel</Button>
            <Button type="submit" loading={saving} disabled={Boolean(clash) || invalidRange}>
              {assigning ? 'Assign' : accepting ? 'Accept suggestion' : 'Save visit'}
            </Button>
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
