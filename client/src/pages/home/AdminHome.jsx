import { Building2, Wallet } from 'lucide-react';

import BuildingResult from '../money/BuildingResult';
import { Figure, monthName } from '../money/moneyBits';
import { taka } from '../quotes/quoteBits';
import { Attention } from './homeBits';

export default function AdminHome({ data }) {
  const { month, buildings, company, owed, withoutManager } = data;

  return (
    <>
      <Attention
        items={[
          { icon: Building2, title: 'Buildings without a manager', meta: withoutManager.join(', '), count: withoutManager.length, to: '/admin/buildings' },
          { icon: Wallet, title: `The company owes ${taka(owed.amount)}`, meta: 'Bills for its own flats', count: owed.bills, to: '/admin/money' },
        ]}
      />

      <section className="pt-4">
        <h2 className="mb-3 text-xl font-semibold">The company's own flats, {monthName(month)}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Figure label="Occupied" value={`${company.occupied} of ${company.flats}`} />
          <Figure label="Rent collected" value={taka(company.rentCollected)} />
          <Figure label="Repair costs" value={taka(company.repairCosts)} />
        </div>
      </section>

      <section className="pt-4">
        <h2 className="mb-3 text-xl font-semibold">Buildings, {monthName(month)}</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {buildings.map((building) => <BuildingResult key={building._id} building={building} month={month} />)}
        </div>
      </section>
    </>
  );
}
