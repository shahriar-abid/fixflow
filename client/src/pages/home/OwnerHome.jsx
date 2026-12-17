import { FileText, Wallet } from 'lucide-react';

import FlatCards from '../setup/FlatCards';
import { Figure } from '../money/moneyBits';
import { taka } from '../quotes/quoteBits';
import { Attention, News } from './homeBits';

export default function OwnerHome({ data }) {
  const { owed, quotesToAnswer, flats, rentAvailable, news } = data;
  const occupied = flats.filter((flat) => flat.occupant).length;

  return (
    <>
      <Attention
        items={[
          { icon: Wallet, title: `You owe ${taka(owed.amount)}`, meta: 'Pay your bills', count: owed.bills, to: '/owner/money' },
          ...quotesToAnswer.map((job) => ({ icon: FileText, title: `Answer the quote: ${job.title}`, meta: job.code, count: 1, to: `/owner/quotes/${job._id}` })),
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Figure label="Occupied" value={`${occupied} of ${flats.length}`} />
        <Figure label="Rent you can withdraw" value={taka(rentAvailable)} hint="Ask for it under My money" />
        <Figure label="Repair costs billed to you" value={taka(flats.reduce((sum, flat) => sum + flat.repairCosts, 0))} />
      </div>

      <section className="pt-4">
        <h2 className="mb-3 text-xl font-semibold">Your flats</h2>
        {flats.length === 0 && <p className="text-sm text-ink-3">The building manager links a flat to you.</p>}
        <FlatCards flats={flats} />
      </section>

      <News news={news} />
    </>
  );
}
