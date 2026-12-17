import { FileText, Hammer } from 'lucide-react';

import ListRow from '../../components/ListRow';
import { dhakaTime } from '../community/communityBits';
import { Attention, ListCard, RequestRow, VisitRow } from './homeBits';

// "17 Dec 2026" in Dhaka
const dhakaDay = (value) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' });

export default function TechnicianHome({ data }) {
  const { visits, jobsToFinish, weather } = data;
  const now = new Date();
  // a visit that already started counts as today
  const isToday = (visit) => dhakaDay(visit.at) === dhakaDay(now) || new Date(visit.at) < now;
  const row = (visit) => <VisitRow key={visit.request + visit.kind} visit={visit} to={`/technician/requests/${visit.request}`} />;

  return (
    <>
      <Attention
        items={[
          { icon: Hammer, title: 'Jobs to inspect and quote', count: data.jobsToQuote, to: '/technician/jobs' },
          { icon: FileText, title: 'Counter-offers to answer', count: data.quotesToRevise, to: '/technician/quotes' },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ListCard title="Today's visits" empty="No visits left today.">
          {visits.filter(isToday).map(row)}
        </ListCard>
        <ListCard title="Upcoming visits" empty="No other visits are planned.">
          {visits.filter((visit) => !isToday(visit)).map(row)}
        </ListCard>
      </div>

      <ListCard title="Repairs to finish" empty="No repairs are waiting for your report.">
        {jobsToFinish.map((job) => <RequestRow key={job._id} request={job} to={`/technician/requests/${job._id}/work`} />)}
      </ListCard>

      {weather.length > 0 && (
        <ListCard title="Weather inspections">
          {weather.map((one) => (
            <ListRow
              key={one.id + one.phase}
              to="/technician/weather"
              title={`${one.building}: ${one.phase} ${one.condition}`}
              meta={`${dhakaTime(one.at)}${one.demo ? ' · demo' : ''}`}
            />
          ))}
        </ListCard>
      )}
    </>
  );
}
