import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import { addExpense, getFund, payVendor, payVisitFee } from '../../api/costs';
import { formatDate } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import Tabs from '../../components/Tabs';
import BuildingBills from '../money/BuildingBills';
import BuildingWithdrawals from '../money/BuildingWithdrawals';
import { Figure } from '../money/moneyBits';
import { taka } from '../quotes/quoteBits';

const EMPTY_FORM = { name: '', details: '', amount: '' };

const KIND_LABELS = {
  openingBalance: 'Opening balance',
  vendorPayment: 'Vendor payment',
  visitFee: 'Visit fee',
  expense: 'Building spending',
  repairBill: 'Repair bill',
  serviceCharge: 'Service charge',
  rent: 'Rent',
  withdrawal: 'Owner withdrawal',
};

const TABS = [
  { value: 'fund', label: 'Fund' },
  { value: 'bills', label: 'Bills' },
  { value: 'withdrawals', label: 'Withdrawals' },
];

// one vendor who is waiting for money
function PayRow({ item, to, note, working, onPay }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl bg-surface px-5 py-4">
      <div className="min-w-0">
        <Link to={to} className="font-mono text-xs text-primary hover:underline">{item.code}</Link>
        <p className="truncate font-semibold">{item.title}</p>
        <p className="text-xs text-ink-3">{item.vendor}{note ? ` · ${note}` : ''}</p>
      </div>
      <Button size="sm" className="shrink-0 whitespace-nowrap" loading={working} onClick={onPay}>Pay {taka(item.amount)}</Button>
    </li>
  );
}

// Member-4: the manager's building fund: balance, payments, spending and history
export default function BuildingFund() {
  // the home page links to a tab with ?tab=
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('tab') || 'fund');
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

  // bills and withdrawals change the fund, so it loads again when the tab changes
  useEffect(() => {
    load();
  }, [tab]);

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

  // send is the function that calls the API
  async function handlePay(job, send) {
    if (!window.confirm(`Pay ${taka(job.amount)} to ${job.vendor} for ${job.code}?`)) return;
    setWorking(true);
    try {
      const res = await send();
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
      <PageHeader title="Building fund" subtitle={`${fund.building.name} · demo money`} />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === 'bills' && <BuildingBills />}
      {tab === 'withdrawals' && <BuildingWithdrawals />}

      {tab === 'fund' && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Figure label="Money you can spend" value={taka(fund.balance)} />
            <Figure label="Held for owners" value={taka(fund.owed)} hint="Rent that belongs to them" />
            <Figure label="Total in the fund" value={taka(fund.total)} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="min-w-0">
              <h2 className="mb-3 text-xl font-semibold">Vendors to pay</h2>
              {fund.unpaidJobs.length + fund.unpaidVisitFees.length === 0 && <p className="text-sm text-ink-3">No vendor is waiting for payment.</p>}
              <ul className="space-y-3">
                {fund.unpaidJobs.map((job) => (
                  <PayRow key={job._id} item={job} to={`/manager/costs/${job._id}`} working={working} onPay={() => handlePay(job, () => payVendor(job._id))} />
                ))}
                {fund.unpaidVisitFees.map((fee) => (
                  <PayRow key={fee._id} item={fee} to={`/manager/quotes/${fee.request}`} note="visit fee, quote rejected" working={working} onPay={() => handlePay(fee, () => payVisitFee(fee._id))} />
                ))}
              </ul>
            </section>

            <form onSubmit={handleExpense} noValidate className="space-y-4 rounded-xl bg-surface p-5 sm:p-6">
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
            <h2 className="mb-3 text-xl font-semibold">History</h2>
            <ul className="divide-y divide-line rounded-xl bg-surface">
              {fund.entries.map((entry) => (
                <li key={entry._id} className="flex items-start justify-between gap-3 px-5 py-4 text-sm sm:px-6">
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
        </>
      )}
    </div>
  );
}
