import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import { createQuote, getJobsToQuote } from '../../api/quotes';
import { formatDateTime } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import PageHeader from '../../components/PageHeader';
import Textarea from '../../components/Textarea';
import { taka } from './quoteBits';

const EMPTY_FORM = { diagnosis: '', visitFee: '', labour: '', parts: '', note: '' };

// technician: jobs in Inspection Scheduled that are waiting for a quote
export default function JobsToQuote() {
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [job, setJob] = useState(null); // the job being quoted
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getJobsToQuote()
      .then((res) => setJobs(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function openForm(selectedJob) {
    setJob(selectedJob);
    setForm(EMPTY_FORM);
    setErrors({});
  }

  // empty boxes count as 0 while typing
  const total = Number(form.visitFee) + Number(form.labour) + Number(form.parts);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const res = await createQuote({ ...form, request: job._id });
      toast.success(res.message);
      navigate(`/technician/quotes/${job._id}`);
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load your jobs" text={error} />;

  return (
    <div>
      <PageHeader title="Jobs to quote" subtitle="After inspecting, post your diagnosis and price." />

      {jobs.length === 0 && <EmptyState title="Nothing to quote" text="Jobs appear here when your vendor assigns you an inspection." />}

      <div className="grid gap-4 lg:grid-cols-2">
        {jobs.map((item) => (
          <div key={item._id} className="flex flex-col box p-6">
            <p className="font-mono text-xs text-ink-3">{item.code}</p>
            <p className="text-lg font-semibold">{item.title}</p>
            <p className="mt-1 text-sm text-ink-3">
              {item.building.name} · {item.scope === 'common' ? `Common area: ${item.area}` : `Flat ${item.flat.no}`} · {item.category}
            </p>
            {item.inspectionVisit && item.inspectionVisit.at && (
              <p className="mt-4 inline-flex self-start rounded-full bg-page px-3 py-1 text-sm font-medium">
                Inspection <span className="mono">{formatDateTime(item.inspectionVisit.at)}</span>
              </p>
            )}
            <p className="mt-4 text-ink-2">{item.description}</p>
            <div className="mt-auto pt-6">
              <Button onClick={() => openForm(item)}>Post quote</Button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={job !== null} onClose={() => setJob(null)} title="Post quote" description={job ? `${job.code}: ${job.title}` : ''}>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Textarea label="Diagnosis *" name="diagnosis" rows={3} maxLength={500} placeholder="What did you find?" value={form.diagnosis} onChange={handleChange} error={errors.diagnosis} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Visit fee *" name="visitFee" type="number" min="0" value={form.visitFee} onChange={handleChange} error={errors.visitFee} />
            <Input label="Labour *" name="labour" type="number" min="0" value={form.labour} onChange={handleChange} error={errors.labour} />
            <Input label="Parts *" name="parts" type="number" min="0" value={form.parts} onChange={handleChange} error={errors.parts} />
          </div>
          <Input label="Note" name="note" maxLength={300} placeholder="What the price covers" value={form.note} onChange={handleChange} error={errors.note} />
          <p className="rounded-xl bg-page p-4 text-sm">
            Total: <span className="text-lg font-bold">{taka(total)}</span>. The visit fee is paid even if the quote is rejected.
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setJob(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Post quote
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
