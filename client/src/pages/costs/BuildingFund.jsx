import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

import { addExpense, getFund, payVendor } from '../../api/costs';
import { formatDate } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import { taka } from '../quotes/quoteBits';

const EMPTY_FORM = { name: '', details: '', amount: '' };

const KIND_LABELS = {
  openingBalance: 'Opening balance',
  vendorPayment: 'Vendor payment',
  visitFee: 'Visit fee',
  expense: 'Building spending',
  repairBill: 'Repair bill',
};

// Member-4: the manager's building fund: balance, payments, spending and history
export default function BuildingFund() {
  const [fund, setFund] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [working, setWorking] = useState(false);

  function load() {
    return getFund()
      .then((res) => setFund(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleExpense(e) {
    e.preventDefault();
    setErrors({});
    setWorking(true);
    try {
      const res = await addExpense(form);
      toast.success(res.message);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setWorking(false);
    }
  }

  async function handlePay(job) {
    if (!window.confirm(`Pay ${taka(job.amount)} to ${job.vendor} for ${job.code}?`)) return;
    setWorking(true);
    try {
      const res = await payVendor(job._id);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      await load();
      setWorking(false);
    }
  }

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load the building fund" text={error} />;

  return (
    <div>
      <h1 className="text-2xl font-bold">Building fund</h1>
      <p className="mb-6 mt-1 text-sm text-ink-3">{fund.building.name} · demo money</p>

      <div className="rounded-xl border border-line bg-surface p-5">
        <p className="text-sm text-ink-3">Money you can spend</p>
        <p className="text-3xl font-bold">{taka(fund.balance)}</p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-semibold">Vendors to pay</h2>
          {fund.unpaidJobs.length === 0 && <p className="text-sm text-ink-3">No completed job is waiting for payment.</p>}
          <ul className="space-y-3">
            {fund.unpaidJobs.map((job) => (
              <li key={job._id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
                <div className="min-w-0">
                  <Link to={`/manager/costs/${job._id}`} className="font-mono text-xs text-primary hover:underline">
                    {job.code}
                  </Link>
                  <p className="truncate font-semibold">{job.title}</p>
                  <p className="text-xs text-ink-3">{job.vendor}</p>
                </div>
                <Button size="sm" loading={working} onClick={() => handlePay(job)}>
                  Pay {taka(job.amount)}
                </Button>
              </li>
            ))}
          </ul>
        </section>

        <form onSubmit={handleExpense} noValidate className="space-y-4 rounded-xl border border-line bg-surface p-5">
          <h2 className="font-semibold">Record other spending</h2>
          <Input label="Name *" name="name" maxLength={150} placeholder="e.g. Cleaning" value={form.name} onChange={handleChange} error={errors.name} />
          <Input label="Details" name="details" maxLength={300} value={form.details} onChange={handleChange} error={errors.details} />
          <Input label="Amount (taka) *" name="amount" type="number" min="1" value={form.amount} onChange={handleChange} error={errors.amount} />
          <Button type="submit" loading={working}>
            Record spending
          </Button>
        </form>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">History</h2>
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
          {fund.entries.map((entry) => (
            <li key={entry._id} className="flex items-start justify-between gap-3 p-4 text-sm">
              <div className="min-w-0">
                <p className="font-semibold">{entry.text}</p>
                <p className="text-xs text-ink-3">
                  {formatDate(entry.at)} · {KIND_LABELS[entry.kind]} · by {entry.by.name}
                  {entry.vendor ? ` · paid to ${entry.vendor.name}` : ''}
                </p>
                {entry.details && <p className="text-xs text-ink-2">{entry.details}</p>}
              </div>
              <p className={`shrink-0 font-semibold ${entry.amount > 0 ? 'text-success' : 'text-danger'}`}>
                {entry.amount > 0 ? '+' : '−'}
                {taka(Math.abs(entry.amount))}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
