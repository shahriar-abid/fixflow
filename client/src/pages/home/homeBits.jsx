import { Link } from 'react-router-dom';

import { formatDate } from '../../lib/format';
import Card from '../../components/Card';
import ListRow from '../../components/ListRow';
import StatusBadge from '../../components/StatusBadge';
import { dhakaTime } from '../community/communityBits';
import { categoryIcon } from '../requests/requestOptions';

// a white box with a title and clickable rows, or a line of text when there are none
export function ListCard({ title, empty, children }) {
  const hasRows = children.length > 0;
  return (
    <section className="overflow-hidden box">
      <h2 className="px-5 pb-3 pt-6 text-xl font-semibold sm:px-6">{title}</h2>
      {hasRows ? <ul className="divide-y divide-line">{children}</ul> : <p className="px-5 pb-6 text-sm text-ink-3 sm:px-6">{empty}</p>}
    </section>
  );
}

// The things waiting for this user. items: [{ icon, title, meta, count, to }]
// An item with count 0 is left out.
export function Attention({ title = 'Needs your attention', empty = 'Nothing is waiting for you.', items }) {
  return (
    <ListCard title={title} empty={empty}>
      {items.filter((item) => item.count > 0).map((item) => (
        <ListRow
          key={item.title + item.to}
          to={item.to}
          icon={item.icon}
          title={item.title}
          meta={item.meta}
          right={<span className="rounded-full mono bg-primary px-3 py-1 text-white">{item.count}</span>}
        />
      ))}
    </ListCard>
  );
}

export function RequestRow({ request, to }) {
  return (
    <ListRow
      to={to}
      icon={categoryIcon(request.category)}
      code={request.code}
      title={request.title}
      meta={request.createdAt ? `Reported ${formatDate(request.createdAt)}` : ''}
      right={<StatusBadge status={request.status} />}
    />
  );
}

// "AC not cooling", "Repair · 18 Dec 2026, 10:00 am · Green View, flat 5B"
export function VisitRow({ visit, to, showTechnician = false }) {
  const kind = visit.kind === 'repair' ? 'Repair' : 'Inspection';
  return (
    <li>
      <Link to={to} className="block px-5 py-4 transition-colors hover:bg-page sm:px-6">
        <p className="font-mono text-xs text-ink-3">{visit.code}</p>
        <p className="break-words font-semibold">{visit.title}</p>
        <p className="mt-0.5 text-sm text-ink-2">{kind} · <span className="mono">{dhakaTime(visit.at)}</span></p>
        <p className="text-sm text-ink-3">{visit.place}{showTechnician ? ` · ${visit.technician}` : ''}</p>
      </Link>
    </li>
  );
}

export function NextMeeting({ meeting, building }) {
  return (
    <Card title="Next meeting">
      {meeting ? (
        <>
          <p className="font-semibold">{dhakaTime(meeting.at)}</p>
          <p className="text-sm text-ink-3">{meeting.place}</p>
        </>
      ) : (
        <p className="text-sm text-ink-3">No meeting is planned yet.</p>
      )}
      <Link to={`/community?tab=meetings${building ? `&building=${building}` : ''}`} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">Open meetings</Link>
    </Card>
  );
}

// each building's latest notices, common-area problems and next meeting
export function News({ news }) {
  return news.map((building) => (
    <div key={building._id} className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <Card title={`News from ${building.name}`}>
        {building.notices.length + building.issues.length === 0 && <p className="text-sm text-ink-3">No notices and no open problems in the common areas.</p>}
        <ul className="divide-y divide-line">
          {building.notices.map((notice) => (
            <li key={notice._id} className="py-3 first:pt-0">
              <p className="break-words font-semibold">{notice.title}</p>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-ink-2">{notice.body}</p>
            </li>
          ))}
          {building.issues.map((issue) => (
            <li key={issue._id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
              <div className="min-w-0">
                <p className="break-words font-semibold">{issue.title}</p>
                <p className="text-sm text-ink-3">Common area: {issue.area}</p>
              </div>
              <StatusBadge status={issue.status} />
            </li>
          ))}
        </ul>
        <Link to={`/maintenance-posts?tab=Notices&building=${building._id}`} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">All notices</Link>
      </Card>
      <NextMeeting meeting={building.nextMeeting} building={building._id} />
    </div>
  ));
}
