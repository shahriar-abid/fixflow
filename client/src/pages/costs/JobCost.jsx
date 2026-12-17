import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { approveExtraCost, getJobCost, payVendor, rejectExtraCost, requestExtraCost } from '../../api/costs';
import { HOME_PATH } from '../../constants';
import { formatDateTime } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { taka } from '../quotes/quoteBits';

const BADGE = {
  Pending: 'bg-warning-soft text-warning',
  Approved: 'bg-success-soft text-success',
  Rejected: 'bg-danger-soft text-danger',
};

// Member-4: one job's money. What each person can do here:
// technician: ask for extra money. handler: approve or reject. manager: pay the vendor.
export default function JobCost() {
  const { requestId } = useParams();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({ amount: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [working, setWorking] = useState(false);

  function load() {
    return getJobCost(requestId)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, [requestId]);

  // action is a function that calls the API
  async function run(action) {
    setErrors({});
    setWorking(true);
    try {
      const res = await action();
      toast.success(res.message);
      setForm({ amount: '', reason: '' });
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      // reload in both cases: someone else may have changed the job
      await load();
      setWorking(false);
    }
  }

  function handleAsk(e) {
    e.preventDefault();
    run(() => requestExtraCost(requestId, form));
  }

  function handlePay() {
    if (!window.confirm(`Pay ${taka(data.vendorAmount)} to the vendor from the building fund?`)) return;
    run(() => payVendor(requestId));
  }

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not open this job's costs" text={error} />;

  const { job, extras } = data;

  return (
    <div className="max-w-2xl">
      <Link to={`${HOME_PATH[user.role]}/costs`} className="text-sm font-semibold text-primary hover:underline">
        ← Back to Job costs
      </Link>

      <div className="mb-6 mt-3 flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-ink-3">{job.code}</p>
          <h1 className="text-xl font-bold sm:text-2xl">{job.title}</h1>
        </div>
        <StatusBadge status={job.status} />
      </div>

      {data.estimated === null ? (
        <EmptyState title="No cost yet" text="The costs appear after a quote is accepted." />
      ) : (
        <>
          <section className="rounded-xl border border-line bg-surface p-5">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-3">Estimated cost (quote {data.quoteCode})</dt>
                <dd>{taka(data.estimated)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-3">Approved extra costs</dt>
                <dd>{taka(data.approvedExtra)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                <dt>Actual cost{job.status === 'Completed' ? '' : ' so far'}</dt>
                <dd>{taka(data.actual)}</dd>
              </div>
            </dl>

            {job.vendorPaid && <p className="mt-4 text-sm font-semibold text-success">The vendor has been paid.</p>}
            {data.canPay && (
              <div className="mt-4 border-t border-line pt-4">
                <Button loading={working} onClick={handlePay}>
                  Pay vendor {taka(data.vendorAmount)}
                </Button>
                <p className="mt-2 text-xs text-ink-3">The accepted quote and the approved extras leave the building fund.</p>
              </div>
            )}
          </section>

          <section className="mt-6">
            <h2 className="mb-3 text-lg font-semibold">Extra costs</h2>
            {extras.length === 0 && <p className="text-sm text-ink-3">No extra cost has been asked for.</p>}

            <ul className="space-y-3">
              {extras.map((extra) => (
                <li key={extra._id} className="rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold">{taka(extra.amount)}</p>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[extra.status]}`}>
                      {extra.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-ink-2">{extra.reason}</p>
                  <p className="mt-1 text-xs text-ink-3">
                    Asked by {extra.requestedBy.name} · {formatDateTime(extra.createdAt)}
                    {extra.decidedBy ? ` · ${extra.status} by ${extra.decidedBy.name}` : ''}
                  </p>
                  {data.canDecide && extra.status === 'Pending' && (
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" loading={working} onClick={() => run(() => approveExtraCost(extra._id))}>
                        Approve
                      </Button>
                      <Button size="sm" variant="danger" loading={working} onClick={() => run(() => rejectExtraCost(extra._id))}>
                        Reject
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {data.canRequestExtra && (
            <form onSubmit={handleAsk} noValidate className="mt-6 space-y-4 rounded-xl border border-line bg-surface p-5">
              <h2 className="font-semibold">Ask for an extra amount</h2>
              <Input
                label="Amount (taka) *"
                name="amount"
                type="number"
                min="1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                error={errors.amount}
              />
              <Input
                label="Reason *"
                name="reason"
                maxLength={300}
                placeholder="What more did you find?"
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                error={errors.reason}
              />
              <Button type="submit" loading={working}>
                Send for approval
              </Button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
