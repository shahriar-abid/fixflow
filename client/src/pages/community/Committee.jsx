import { useEffect, useState } from 'react';

import { getCommittee } from '../../api/community';
import { formatDate } from '../../lib/format';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import { taka } from '../quotes/quoteBits';
import { Figure, MoneyRow } from '../money/moneyBits';

// who is on the committee; its members and the manager also see the building fund
export default function Committee({ board }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getCommittee(board.building)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, [board.building]);

  if (error) return <EmptyState title="Could not load the committee" text={error} />;
  if (!data) return <Loader />;

  const { members, fund } = data;

  return (
    <div className="space-y-4">
      <Card title="Committee" subtitle="Flat owners chosen by the company. They decide the topics at meetings.">
        {members.length === 0 && <p className="text-sm text-ink-3">Nobody is on the committee yet.</p>}
        <ul className="divide-y divide-line">
          {members.map((member) => (
            <li key={member._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <span className="font-semibold">{member.name}</span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-ink-2">{member.committee}</span>
            </li>
          ))}
        </ul>
      </Card>

      {fund && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Figure label="The building can spend" value={taka(fund.balance)} />
            <Figure label="Held for owners" value={taka(fund.owed)} />
            <Figure label="Total in the fund" value={taka(fund.total)} />
          </div>
          <Card title="Latest income and spending" subtitle="Rent and owner withdrawals are private, so they are not listed.">
            <ul className="divide-y divide-line">
              {fund.entries.map((entry) => (
                <MoneyRow key={entry._id} title={entry.text} meta={[formatDate(entry.at), entry.details].filter(Boolean).join(' · ')} amount={entry.amount} />
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
