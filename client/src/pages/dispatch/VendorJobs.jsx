import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

import { assignTechnician, declineJob, getVendorJobs, getVendorTechnicians } from '../../api/dispatch';
import { REQUEST_STATUS } from '../../constants';
import { formatDateTime } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import StatusBadge from '../../components/StatusBadge';
import Textarea from '../../components/Textarea';

// vendor: jobs the manager sent, and assigning one of its technicians
export default function VendorJobs() {
  const [jobs, setJobs] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [job, setJob] = useState(null); // the job being assigned
  const [technician, setTechnician] = useState('');
  const [at, setAt] = useState('');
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

  function openForm(selectedJob) {
    setJob(selectedJob);
    setTechnician('');
    setAt('');
    setErrors({});
  }

  async function handleAssign(e) {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      // the input gives local time ("2026-12-09T10:00"); the server wants a full ISO date-time
      const isoTime = at ? new Date(at).toISOString() : '';
      const res = await assignTechnician(job._id, { technician, at: isoTime });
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

  // the technician picked in the form, to show their booked visits
  const picked = technicians.find((item) => item._id === technician);

  return (
    <div>
      <h1 className="text-2xl font-bold">Jobs</h1>
      <p className="mb-6 mt-1 text-sm text-ink-3">Jobs sent to you by building managers. Assign a technician and an inspection time.</p>

      {jobs.length === 0 && <EmptyState title="No jobs right now" text="New jobs appear here when a manager sends one." />}

      <ul className="space-y-3">
        {jobs.map((item) => (
          <li key={item._id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-xs text-ink-3">{item.code}</p>
                <p className="font-semibold">{item.title}</p>
                <p className="text-xs text-ink-3">
                  {item.building.name} · {item.scope === 'common' ? `Common area: ${item.area}` : `Flat ${item.flat.no}`} · {item.category} · {item.priority}
                </p>
              </div>
              <StatusBadge status={item.status} />
            </div>

            <p className="mt-2 text-sm text-ink-2">{item.description}</p>
            {item.preferredTech && (
              <p className="mt-2 text-sm">
                <span className="text-ink-3">Resident prefers: </span>
                {item.preferredTech}
              </p>
            )}
            {item.dispatchNote && (
              <p className="text-sm">
                <span className="text-ink-3">Manager's note: </span>
                {item.dispatchNote}
              </p>
            )}

            <Link to={`/vendor/requests/${item._id}`} className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">Timeline and comments</Link>
            {item.status === REQUEST_STATUS.VENDOR_REQUESTED && (
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Button onClick={() => openForm(item)}>Assign technician</Button>
                <Button variant="secondary" onClick={() => openDecline(item)}>
                  Decline job
                </Button>
              </div>
            )}
            {item.status === REQUEST_STATUS.INSPECTION_SCHEDULED && (
              <p className="mt-3 text-sm font-medium">
                {item.technician.name} · inspection {formatDateTime(item.inspectionVisit.at)}
              </p>
            )}
          </li>
        ))}
      </ul>

      <Modal open={job !== null} onClose={() => setJob(null)} title="Assign technician" description={job ? `${job.code}: ${job.title}` : ''}>
        <form onSubmit={handleAssign} noValidate className="space-y-4">
          <Select
            label="Technician"
            name="technician"
            value={technician}
            onChange={(e) => setTechnician(e.target.value)}
            placeholder="Select a technician"
            options={technicians.map((item) => ({ value: item._id, label: `${item.name} (${item.skills.join(', ') || 'no skills listed'})` }))}
            error={errors.technician}
          />

          {picked && (
            <div className="rounded-lg bg-page p-3 text-sm">
              <p className="font-medium">{picked.name}'s booked visits</p>
              {picked.visits.length === 0 && <p className="text-ink-3">None. Free at any time.</p>}
              {picked.visits.map((visit) => (
                <p key={`${visit.code}-${visit.kind}`} className="text-ink-2">
                  {formatDateTime(visit.at)} · {visit.kind} · {visit.code}
                </p>
              ))}
            </div>
          )}

          <Input label="Inspection date and time" name="at" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} error={errors.at} />

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setJob(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Assign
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
