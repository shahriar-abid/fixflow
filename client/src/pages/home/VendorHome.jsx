import { Briefcase, CalendarClock, FileText } from 'lucide-react';

import { formatDate } from '../../lib/format';
import Card from '../../components/Card';
import { Figure, MoneyRow } from '../money/moneyBits';
import { taka } from '../quotes/quoteBits';
import { Attention, ListCard, VisitRow } from './homeBits';

export default function VendorHome({ data }) {
  const { visits, payments } = data;

  return (
    <>
      <Attention
        items={[
          { icon: Briefcase, title: 'New jobs to assign', count: data.newJobs, to: '/vendor/jobs' },
          { icon: CalendarClock, title: 'Visits a resident wants to move', count: data.visitsToMove, to: '/vendor/jobs' },
          { icon: FileText, title: 'Counter-offers to answer', count: data.quotesToRevise, to: '/vendor/quotes' },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Figure label="Quotes waiting for an answer" value={data.quotesWaiting} />
        <Figure label="Payments received" value={taka(data.received)} />
      </div>

      <ListCard title="Upcoming visits" empty="Your technicians have no visits planned.">
        {visits.map((visit) => <VisitRow key={visit.request + visit.kind} visit={visit} to={`/vendor/requests/${visit.request}`} showTechnician />)}
      </ListCard>

      <Card title="Latest payments">
        {payments.length === 0 && <p className="text-sm text-ink-3">You have not been paid for a job yet.</p>}
        <ul className="divide-y divide-line">
          {payments.map((payment) => (
            // the fund saves money going out as a negative amount
            <MoneyRow key={payment._id} title={payment.request ? `${payment.request.code}: ${payment.request.title}` : payment.text} meta={formatDate(payment.at)} amount={-payment.amount} />
          ))}
        </ul>
      </Card>
    </>
  );
}
