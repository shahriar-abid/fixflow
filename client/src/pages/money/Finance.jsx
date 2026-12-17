import { useEffect, useState } from 'react';

import { getFinance } from '../../api/money';
import Card from '../../components/Card';
import Detail from '../../components/Detail';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import Tabs from '../../components/Tabs';
import { taka } from '../quotes/quoteBits';
import { Figure, monthName } from './moneyBits';

const RANGES = [
  { value: 'month', label: 'This month' },
  { value: 'all', label: 'All time' },
];

// admin: is each building doing well, and what do the company's own flats earn
export default function Finance() {
  const [range, setRange] = useState('month');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getFinance(range)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, [range]);

  if (error) return <EmptyState title="Could not load the finance page" text={error} />;
  if (!data) return <Loader />;

  const { buildings, company } = data;

  return (
    <div>
      <PageHeader title="Finance" subtitle="A building's money is its own: income is service charges and repair bills, never rent." />
      <Tabs tabs={RANGES} value={range} onChange={setRange} />

      <h2 className="mb-3 text-xl font-semibold">The company's own flats</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <Figure label="Occupied" value={`${company.occupied} of ${company.flats}`} />
        <Figure label="Rent collected" value={taka(company.rentCollected)} />
        <Figure label="Repair costs" value={taka(company.repairCosts)} />
      </div>

      <h2 className="mb-3 mt-8 text-xl font-semibold">Buildings</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {buildings.map((building) => {
          const result = building.income - building.spending;
          return (
            <Card key={building._id} title={building.name}>
              <dl className="grid grid-cols-2 gap-5">
                <Detail label="Income">{taka(building.income)}</Detail>
                <Detail label="Spending">{taka(building.spending)}</Detail>
                <Detail label="Result">
                  <span className={result < 0 ? 'text-danger' : 'text-success'}>{result < 0 ? '−' : ''}{taka(Math.abs(result))}</span>
                </Detail>
                <Detail label={`Collected, ${monthName(data.month)}`}>{building.collectionRate === null ? 'No bills yet' : `${building.collectionRate}%`}</Detail>
                <Detail label="Fund can spend">{taka(building.balance)}</Detail>
                <Detail label="Held for owners">{taka(building.owed)}</Detail>
                <Detail label="Open repairs">{building.openRepairs}</Detail>
              </dl>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
