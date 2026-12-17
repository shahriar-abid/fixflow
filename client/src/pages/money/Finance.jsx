import { useEffect, useState } from 'react';

import { getFinance } from '../../api/money';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import Tabs from '../../components/Tabs';
import { taka } from '../quotes/quoteBits';
import BuildingResult from './BuildingResult';
import { Figure } from './moneyBits';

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
        {buildings.map((building) => <BuildingResult key={building._id} building={building} month={data.month} />)}
      </div>
    </div>
  );
}
