import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { generateBills, getBuildingBills } from '../../api/money';
import { formatDate } from '../../lib/format';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import { MoneyRow, monthName } from './moneyBits';

// the Bills tab of the building fund: make this month's bills and see who paid
export default function BuildingBills() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const [withoutRent, setWithoutRent] = useState([]);

  function load() {
    return getBuildingBills()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleGenerate() {
    setWorking(true);
    try {
      const res = await generateBills();
      toast.success(res.message);
      setWithoutRent(res.data.withoutRent);
    } catch (err) {
      toast.error(err.message);
    } finally {
      await load();
      setWorking(false);
    }
  }

  if (error) return <EmptyState title="Could not load the bills" text={error} />;
  if (!data) return <Loader />;

  return (
    <div className="space-y-4">
      <Card
        title="Monthly bills"
        subtitle="Service charge, plus rent for a tenant. A flat that already has this month's bill is not billed again."
      >
        <Button size="sm" className="mb-6" loading={working} onClick={handleGenerate}>Generate bills for {monthName(data.month)}</Button>
        {withoutRent.length > 0 && (
          <p role="alert" className="mb-4 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning">
            Not billed, because the rent is not set: flat {withoutRent.join(', ')}. Set it on the Flats page, then generate again.
          </p>
        )}
        {data.monthlyBills.length === 0 && <p className="text-sm text-ink-3">No monthly bill yet.</p>}
        <ul className="divide-y divide-line">
          {data.monthlyBills.map((bill) => (
            <MoneyRow key={bill._id} title={`Flat ${bill.flat.no}, ${bill.payer.name}`} meta={`${monthName(bill.month)}${bill.paidAt ? ` · Paid ${formatDate(bill.paidAt)}` : ''}`} amount={bill.total} status={bill.status} />
          ))}
        </ul>
      </Card>

      <Card title="Repair bills" subtitle="Made when a repair inside a flat is confirmed, or for the visit when its quote is rejected.">
        {data.repairBills.length === 0 && <p className="text-sm text-ink-3">No repair bill yet.</p>}
        <ul className="divide-y divide-line">
          {data.repairBills.map((bill) => (
            <MoneyRow key={bill._id} title={bill.request.title} meta={`${bill.kind === 'visitFee' ? 'Visit fee · ' : ''}${bill.request.code} · Flat ${bill.flat.no} · ${bill.payer.name}`} amount={bill.amount} status={bill.status} />
          ))}
        </ul>
      </Card>
    </div>
  );
}
