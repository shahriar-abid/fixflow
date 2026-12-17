import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { addDemoMoney, addToMonthlyBill, getMyMoney, payMonthlyBill, payRepairBill, requestWithdrawal } from '../../api/money';
import { formatDate } from '../../lib/format';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import PageHeader from '../../components/PageHeader';
import Select from '../../components/Select';
import Textarea from '../../components/Textarea';
import { taka } from '../quotes/quoteBits';
import { Figure, MoneyRow, monthName } from './moneyBits';

const TOP_UP = 50000;

// "Service charge ৳3,500 · Rent ৳25,000 · Repairs ৳1,200"
function billParts(bill) {
  const parts = [`Service charge ${taka(bill.serviceCharge)}`];
  if (bill.rent > 0) parts.push(`Rent ${taka(bill.rent)}`);
  const repairs = bill.repairBills.reduce((sum, repair) => sum + repair.amount, 0);
  if (repairs > 0) parts.push(`Repairs ${taka(repairs)}`);
  if (bill.paidAt) parts.push(`Paid ${formatDate(bill.paidAt)}`);
  return parts.join(' · ');
}

// resident, owner and company: bills to pay, and the rent collected for their flats
export default function MyMoney() {
  const [money, setMoney] = useState(null);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [form, setForm] = useState({ building: '', amount: '', bankDetails: '' });
  const [errors, setErrors] = useState({});

  function load() {
    return getMyMoney()
      .then((res) => setMoney(res.data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, []);

  // action is a function that calls the API
  async function run(action) {
    setErrors({});
    setWorking(true);
    try {
      const res = await action();
      toast.success(res.message);
      setWithdrawing(false);
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      await load();
      setWorking(false);
    }
  }

  function pay(bill, amount, send) {
    if (window.confirm(`Pay ${taka(amount)} for ${bill.code} from your wallet?`)) run(() => send(bill._id));
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function openWithdraw() {
    setForm({ building: money.balances[0].building._id, amount: '', bankDetails: '' });
    setErrors({});
    setWithdrawing(true);
  }

  if (error) return <EmptyState title="Could not load your money" text={error} />;
  if (!money) return <Loader />;

  const { monthlyBills, repairBills, balances, entries, withdrawals } = money;
  // a repair inside a monthly bill is already counted there
  const unpaidRepairs = repairBills.filter((bill) => bill.status === 'Unpaid' || bill.status === 'Added');
  const unpaidMonths = monthlyBills.filter((bill) => bill.status === 'Unpaid');
  const owed = unpaidRepairs.reduce((sum, bill) => sum + bill.amount, 0) + unpaidMonths.reduce((sum, bill) => sum + bill.total, 0);
  const rentHeld = balances.reduce((sum, row) => sum + row.balance, 0);

  return (
    <div>
      <PageHeader title="My money" subtitle="Your bills and payments. All money here is demo money." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Figure label="You owe" value={taka(owed)} hint={owed === 0 ? 'Nothing to pay' : `${unpaidMonths.length + unpaidRepairs.length} unpaid bill(s)`} />
        <div className="rounded-xl bg-surface p-6">
          <p className="text-sm text-ink-3">Wallet</p>
          <p className="mt-1 text-3xl font-bold">{taka(money.wallet)}</p>
          <Button variant="secondary" size="sm" className="mt-3" loading={working} onClick={() => run(() => addDemoMoney(TOP_UP))}>
            Add {taka(TOP_UP)} demo money
          </Button>
        </div>
        {balances.length > 0 && (
          <div className="rounded-xl bg-surface p-6">
            <p className="text-sm text-ink-3">Rent collected for you</p>
            <p className="mt-1 text-3xl font-bold">{taka(rentHeld)}</p>
            {balances.map((row) => (
              <p key={row.building._id} className="mt-1 text-sm text-ink-3">{row.building.name}: {taka(row.available)} free to withdraw</p>
            ))}
            <Button size="sm" className="mt-3" disabled={balances.every((row) => row.available <= 0)} onClick={openWithdraw}>Withdraw</Button>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-4">
        <Card title="Monthly bills">
          {monthlyBills.length === 0 && <p className="text-sm text-ink-3">No monthly bill yet.</p>}
          <ul className="divide-y divide-line">
            {monthlyBills.map((bill) => (
              <MoneyRow key={bill._id} title={`${monthName(bill.month)}, flat ${bill.flat.no}`} meta={billParts(bill)} amount={bill.total} status={bill.status}>
                {bill.status === 'Unpaid' && <Button size="sm" loading={working} onClick={() => pay(bill, bill.total, payMonthlyBill)}>Pay now</Button>}
              </MoneyRow>
            ))}
          </ul>
        </Card>

        <Card title="Repair bills">
          {repairBills.length === 0 && <p className="text-sm text-ink-3">No repair bill yet.</p>}
          <ul className="divide-y divide-line">
            {repairBills.map((bill) => (
              <MoneyRow
                key={bill._id}
                title={bill.request.title}
                meta={`${bill.kind === 'visitFee' ? 'Visit fee, quote rejected · ' : ''}${bill.request.code} · Flat ${bill.flat.no} · ${formatDate(bill.createdAt)}`}
                amount={bill.amount}
                status={bill.status}
              >
                {(bill.status === 'Unpaid' || bill.status === 'Added') && (
                  <Button size="sm" loading={working} onClick={() => pay(bill, bill.amount, payRepairBill)}>Pay now</Button>
                )}
                {bill.status === 'Unpaid' && bill.flat._id === money.homeFlat && (
                  <Button variant="secondary" size="sm" loading={working} onClick={() => run(() => addToMonthlyBill(bill._id))}>Add to next month's bill</Button>
                )}
              </MoneyRow>
            ))}
          </ul>
        </Card>

        {withdrawals.length > 0 && (
          <Card title="Withdrawals">
            <ul className="divide-y divide-line">
              {withdrawals.map((withdrawal) => (
                <MoneyRow
                  key={withdrawal._id}
                  title={withdrawal.building.name}
                  meta={[`Asked ${formatDate(withdrawal.createdAt)}`, withdrawal.reference && `Reference ${withdrawal.reference}`, withdrawal.declineReason].filter(Boolean).join(' · ')}
                  amount={withdrawal.amount}
                  status={withdrawal.status}
                />
              ))}
            </ul>
          </Card>
        )}

        {entries.length > 0 && (
          <Card title="Rent history">
            <ul className="divide-y divide-line">
              {entries.map((entry) => (
                <MoneyRow key={entry._id} title={entry.text} meta={`${formatDate(entry.at)} · ${entry.building.name}`} amount={entry.amount} />
              ))}
            </ul>
          </Card>
        )}
      </div>

      <Modal open={withdrawing} onClose={() => setWithdrawing(false)} title="Withdraw rent" description="The manager sends the money to your bank and enters the reference number here.">
        <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => requestWithdrawal(form)); }}>
          {balances.length > 1 && (
            <Select label="Building" name="building" value={form.building} onChange={handleChange} error={errors.building} options={balances.map((row) => ({ value: row.building._id, label: `${row.building.name} (${taka(row.available)})` }))} />
          )}
          <Input label="Amount (taka) *" name="amount" type="number" min="1" value={form.amount} onChange={handleChange} error={errors.amount} />
          <Textarea label="Bank details *" name="bankDetails" rows={3} maxLength={300} placeholder="Demo only, do not enter a real account" value={form.bankDetails} onChange={handleChange} error={errors.bankDetails} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setWithdrawing(false)}>Cancel</Button>
            <Button type="submit" loading={working}>Ask to withdraw</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
