import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, ShieldCheck, Wrench } from 'lucide-react';
import { getMaintenanceHistory } from '../../api/assets';
import { useAuth } from '../../context/AuthContext';
import { REQUEST_STATUS as S } from '../../constants';
import { formatDate, formatDateTime } from '../../lib/format';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import AssetQR from './AssetQR';
import { AssetStatusBadge, dateOrDash, placeLabel, WarrantyLabel } from './assetBits';

const groups = [
  { label: 'Open', color: 'bg-primary' },
  { label: 'Completed', color: 'bg-teal-600' },
  { label: 'Cancelled or rejected', color: 'bg-slate-400' },
];

function groupOf(job) {
  if (job.status === S.COMPLETED) return 1;
  if ([S.CANCELLED, S.REJECTED].includes(job.status)) return 2;
  return 0;
}

function JobHistory({ jobs, role }) {
  const [filter, setFilter] = useState(null);
  const counts = groups.map((_, index) => jobs.filter(job => groupOf(job) === index).length);
  const visible = filter === null ? jobs : jobs.filter(job => groupOf(job) === filter);
  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <h2 className="flex items-center gap-2 font-semibold"><Wrench className="size-4" /> Linked jobs ({jobs.length})</h2>
      {!jobs.length ? <p className="mt-3 text-sm text-ink-3">No jobs linked yet.</p> : (
        <>
          <div aria-hidden="true" className="mt-4 flex h-3 overflow-hidden rounded-full">
            {groups.map(({ label, color }, i) => (
              <div key={label} className={color} style={{ width: `${100 * counts[i] / jobs.length}%` }} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <button onClick={() => setFilter(null)} aria-pressed={filter === null}
              className="rounded-md px-3 py-1.5 aria-pressed:bg-primary-soft aria-pressed:text-primary">All jobs</button>
            {groups.map(({ label, color }, i) => (
              <button key={label} disabled={!counts[i]} aria-pressed={filter === i} onClick={() => setFilter(i)}
                className="flex items-center gap-2 rounded-md px-3 py-1.5 aria-pressed:bg-primary-soft disabled:opacity-60">
                <span className={`size-2.5 rounded-full ${color}`} />{label} ({counts[i]})
              </button>
            ))}
          </div>
          <ol className="mt-4 divide-y divide-line">
            {visible.map(job => (
              <li key={job._id} className="space-y-2 py-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink-3">
                    {job.code} · {job.preventiveDue ? 'Preventive maintenance' : 'Repair'} · Opened {formatDate(job.createdAt)}
                  </span>
                  <StatusBadge status={job.status} />
                </div>
                <h3 className="text-base font-semibold">{job.title}</h3>
                {job.preventiveDue && <p>Service due {formatDate(job.preventiveDue)}</p>}
                {job.inspectionVisit?.at && <p>Inspection scheduled for {formatDateTime(job.inspectionVisit.at)}</p>}
                {job.repairVisit?.at && <p>Repair scheduled for {formatDateTime(job.repairVisit.at)}</p>}
                {job.completedAt && <p>Completed {formatDate(job.completedAt)}</p>}
                {job.report && (
                  <div className="space-y-3 rounded-lg bg-page p-4">
                    <p className="text-xs text-ink-3">Work report submitted {formatDateTime(job.report.submittedAt)}</p>
                    <div><h4 className="font-semibold">Diagnosis</h4><p className="whitespace-pre-wrap">{job.report.diagnosis}</p></div>
                    <div><h4 className="font-semibold">Work performed</h4><p className="whitespace-pre-wrap">{job.report.notes}</p></div>
                    <div>
                      <h4 className="font-semibold">Parts used</h4>
                      {!job.report.parts.length && <p>No parts recorded.</p>}
                      {job.report.parts.map((part, i) => (
                        <div key={i} className="mt-1 flex flex-wrap justify-between gap-2">
                          <span>{part.name} × {part.quantity}</span><span className="text-ink-3">{part.source}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {job.canOpen && <Link className="inline-block font-semibold text-primary hover:underline"
                  to={`/${role}/requests/${job._id}`}>Open job →</Link>}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

const dhakaDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dhaka' });

export default function MaintenanceHistory() {
  const { id } = useParams();
  const { user } = useAuth();
  const { state } = useLocation();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    getMaintenanceHistory(id)
      .then(res => { if (active) setData(res.data); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [id]);

  if (error) return <EmptyState title="Cannot open asset history" text={error} />;
  if (!data) return <Loader />;
  const { asset, jobs } = data;
  const manager = user.role === 'manager';
  const today = dhakaDay.format(new Date());
  const due = asset.nextServiceDue && dhakaDay.format(new Date(asset.nextServiceDue));
  const dueLabel = !due ? 'Not scheduled' : due < today ? 'Overdue' : due === today ? 'Due today' : 'Upcoming';
  const back = manager ? `/manager/assets/${id}` : `/technician/daily-task?${state?.schedule || ''}`;

  return (
    <div className="space-y-5 wrap-anywhere">
      <Link to={back} className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
        <ArrowLeft className="size-4" /> {manager ? 'Asset details' : 'My schedule'}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink-3">{asset.code} · Maintenance history</p>
          <h1 className="text-2xl font-bold">{asset.name}</h1>
          <p className="mt-1 text-sm text-ink-2">{[asset.type, asset.model, placeLabel(asset), asset.location].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <AssetStatusBadge status={asset.status} />
          <AssetQR id={id} label={asset.code + ' - ' + asset.name} />
        </div>
      </div>
      <div className="grid gap-4 text-sm sm:grid-cols-2">
        <section className="space-y-2 rounded-xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-semibold"><CalendarClock className="size-4 text-primary" /> Next service</h2>
          <p className={`text-lg font-semibold ${due && due <= today ? 'text-warning' : ''}`}>
            {dueLabel}{due && ' · ' + formatDate(asset.nextServiceDue)}
          </p>
          <p>Last service · {dateOrDash(asset.lastServiceDate)}</p>
          <p>Interval · {asset.serviceIntervalDays ? asset.serviceIntervalDays + ' days' : 'Not set'}</p>
        </section>
        <section className="space-y-2 rounded-xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4 text-primary" /> Warranty</h2>
          <p className="text-lg"><WarrantyLabel status={asset.warrantyStatus} />{asset.warrantyEnd && ' · ' + formatDate(asset.warrantyEnd)}</p>
          <p>Installed · {dateOrDash(asset.installDate)}</p>
          <p>Supplier · {asset.supplier?.name || 'Not recorded'}</p>
        </section>
      </div>
      <JobHistory jobs={jobs} role={user.role} />
    </div>
  );
}
