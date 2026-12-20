import { SectionTitle } from './TechnicianUI';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CloudRain, List, CalendarCheck, CalendarClock, CalendarDays, Check, ChevronLeft, ChevronRight, MapPin, RefreshCw, Search, Wrench } from 'lucide-react';

import { connectCalendar, disconnectCalendar, getDailyTask, syncCalendar } from '../../api/dispatch';
import { PriorityLabel } from '../requests/RequestBits';
import AssetQR from '../assets/AssetQR';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import PageHeader from '../../components/PageHeader';
import { REQUEST_STATUS as S } from '../../constants';

const zone = { timeZone: 'Asia/Dhaka' };
const dateFormat = new Intl.DateTimeFormat('sv-SE', zone);
const dayKey = (value) => dateFormat.format(new Date(value));
const dayDate = (day) => new Date(`${day}T12:00:00+06:00`);
const shiftDay = (day, offset) => dayKey(dayDate(day).getTime() + offset * 86400000);
const time = (value) => new Date(value).toLocaleTimeString('en-GB', { ...zone, hour: 'numeric', minute: '2-digit', hour12: true });
const shortDate = (date) => date.toLocaleDateString('en-GB', {
  ...zone, day: 'numeric', month: 'short', year: dayKey(date).slice(0, 4) !== dayKey(Date.now()).slice(0, 4) ? 'numeric' : undefined,
});
const onDay = (visit, day) => dayKey(visit.at) <= day && dayKey(new Date(visit.endAt) - 1) >= day;
const inProgress = (visit) => visit.kind === 'repair' && visit.status === S.IN_PROGRESS;

const filters = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'inspection', label: 'Inspections', match: (visit) => visit.kind === 'inspection' },
  { id: 'repair', label: 'Repairs', match: (visit) => visit.kind === 'repair' },
  { id: 'active', label: 'In progress', match: inProgress },
];

function VisitRow({ visit, showDate, schedule }) {
  const inspection = visit.kind === 'inspection';
  const active = inProgress(visit);
  const action = inspection ? 'View request' : active ? 'Update progress' : visit.status === S.REPAIR_SCHEDULED ? 'Open repair' : 'View report';
  const overnight = dayKey(visit.at) !== dayKey(visit.endAt);
  return (
    <article>
      <Link to={`/technician/requests/${visit.request}${inspection ? '' : '/work'}`} state={{ schedule }}
        className="group block p-5 transition-colors hover:bg-page sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:gap-5">
          <div className="flex shrink-0 flex-wrap items-center gap-x-2 text-sm tabular-nums sm:w-24 sm:flex-col sm:items-start sm:gap-1 sm:border-r sm:border-line">
            {(showDate || overnight) && <span className="text-xs font-medium text-ink-3">{shortDate(new Date(visit.at))}</span>}
            <span className="text-base font-bold">{time(visit.at)}</span>
            <span className="text-ink-3"><span className="sm:hidden">– </span>{time(visit.endAt)}</span>
            {overnight && <span className="text-xs text-ink-3">{shortDate(new Date(visit.endAt))}</span>}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium capitalize ${inspection ? 'bg-muted text-ink-2' : 'bg-progress-soft text-progress'}`}>
                {inspection ? <Search className="size-3.5" /> : <Wrench className="size-3.5" />}{visit.kind}
              </span>
              <span className="font-mono">{visit.code}</span>
              <PriorityLabel priority={visit.priority} />
              {active && <span className="rounded-full bg-warning-soft px-2 py-1 font-semibold text-warning">In progress</span>}
              {visit.synced && <span className="flex items-center gap-1 text-success"><CalendarCheck className="size-4" />Synced</span>}
            </div>
            <h3 className="font-semibold wrap-anywhere">{visit.title}</h3>
            <p className="flex items-start gap-1 text-sm text-ink-3 wrap-anywhere"><MapPin className="mt-0.5 size-4 shrink-0" />{visit.location}</p>
          </div>
          <span className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-full px-4 text-sm font-semibold transition-colors sm:self-center ${inspection ? 'bg-muted text-ink group-hover:bg-line' : 'bg-primary text-white group-hover:bg-primary-dark'}`}>
            {action}<ChevronRight className="size-4" />
          </span>
        </div>
      </Link>
      {visit.asset && (
        <div className="flex flex-wrap items-center gap-3 px-5 pb-5 sm:pl-[8.75rem]">
          <Link to={`/assets/${visit.asset}/history`} state={{ schedule }}
            className="inline-flex h-9 items-center rounded-full bg-muted px-4 text-sm font-semibold hover:bg-line">Asset history</Link>
          <AssetQR id={visit.asset} label={`Asset for ${visit.code}`} />
        </div>
      )}
    </article>
  );
}

export default function DailyTask() {
  const [params, setParams] = useSearchParams();
  const today = dayKey(Date.now());
  const date = params.get('day');
  const day = /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(dayDate(date)) ? date : today;
  const allDates = params.get('view') === 'all';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  function update(values) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  }

  function setDay(value) {
    update({ day: value, view: '' });
  }

  async function load() {
    try {
      const res = await getDailyTask();
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, []);

  useEffect(() => {
    if (!data?.pending) return;
    const timer = setTimeout(load, 5000);
    return () => clearTimeout(timer);
  }, [data?.pending]);

  useEffect(() => {
    const result = params.get('calendar');
    if (!result) return;
    if (result === 'connected') toast.success('Google Calendar connected', { id: 'calendar' });
    else toast.error('Could not connect Google Calendar. Please try again.', { id: 'calendar' });
    update({ calendar: '' });
  }, [params, setParams]);

  async function handleCalendar(action) {
    setBusy(true);
    try {
      const res = await action();
      if (res.data?.url) {
        window.location.assign(res.data.url);
        return;
      }
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDisconnecting(false);
      await load();
      setBusy(false);
    }
  }

  if (error) return <EmptyState title="Could not load visits" text={error} action={<Button onClick={load}>Try again</Button>} />;
  if (!data) return <Loader />;

  const { visits, configured, connected, pending } = data;
  const selected = dayDate(day);
  const first = shiftDay(day, -selected.getUTCDay());
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(first, i));
  const otherVisits = visits.filter((visit) => !onDay(visit, day));
  const ongoing = otherVisits.filter(inProgress);
  const remaining = otherVisits.filter((visit) => !inProgress(visit));
  const upcoming = remaining.filter((visit) => new Date(visit.endAt) > new Date()).slice(0, 3);
  const nearby = upcoming.length ? upcoming : remaining.slice(-3).reverse();
  const filter = filters.find((item) => item.id === params.get('type')) || filters[0];
  const search = params.get('search') || '';
  const query = search.trim().toLowerCase();
  const tasks = visits.filter((visit) => {
    if (!allDates && !onDay(visit, day)) return false;
    return [visit.code, visit.title, visit.location, visit.priority].join(' ').toLowerCase().includes(query);
  });
  const visible = tasks.filter(filter.match);
  if (allDates) {
    visible.sort((a, b) => {
      const pastA = dayKey(a.endAt) < today;
      const pastB = dayKey(b.endAt) < today;
      if (pastA !== pastB) return pastA ? 1 : -1;
      return pastA ? new Date(b.at) - new Date(a.at) : new Date(a.at) - new Date(b.at);
    });
  }
  const schedule = params.toString();
  const filtered = Boolean(search || filter.id !== 'all');

  return (
    <div className="space-y-5">
      <PageHeader title="My schedule" subtitle="Inspections and repairs in Dhaka time" action={(
        <div className="inline-flex rounded-full bg-muted p-1">
          {[['Day', CalendarDays], ['All dates', List]].map(([label, Icon], i) => (
            <button key={label} aria-pressed={allDates === Boolean(i)} onClick={() => update({ view: i ? 'all' : '' })}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${allDates === Boolean(i) ? 'bg-surface text-ink shadow-sm' : 'text-ink-3 hover:text-ink'}`}>
              <Icon className="size-4" />{label}
            </button>
          ))}
        </div>
      )} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0 space-y-4">
          {!allDates && (
            <div className="rounded-xl bg-surface p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex w-full items-center justify-between gap-1 sm:w-auto">
                  <Button variant="secondary" size="icon" aria-label="Previous week" onClick={() => setDay(shiftDay(day, -7))}><ChevronLeft className="size-4" /></Button>
                  <h2 className="min-w-32 text-center font-semibold">{selected.toLocaleDateString('en-GB', { ...zone, month: 'long', year: 'numeric' })}</h2>
                  <Button variant="secondary" size="icon" aria-label="Next week" onClick={() => setDay(shiftDay(day, 7))}><ChevronRight className="size-4" /></Button>
                </div>
                <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
                  <Button variant="secondary" onClick={() => setDay(today)}>Today</Button>
                  <input aria-label="Choose date" type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} className="h-11 rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-ink" />
                </div>
              </div>
              <div className="mt-3 grid grid-cols-7 gap-1 sm:gap-2">
                {week.map((date) => {
                  const active = date === day;
                  const booked = visits.some((visit) => onDay(visit, date));
                  return (
                    <button key={date} aria-pressed={active} onClick={() => setDay(date)}
                      className={`flex flex-col items-center gap-1 rounded-lg py-2 font-medium transition-colors ${active ? 'bg-primary text-white' : date === today ? 'bg-line text-ink' : 'bg-page text-ink-2 hover:bg-muted'}`}>
                      <span className="text-xs">{dayDate(date).toLocaleDateString('en-GB', { ...zone, weekday: 'short' })}</span>
                      <span className="text-lg font-semibold">{Number(date.slice(-2))}</span>
                      <span className={`size-1.5 rounded-full ${!booked ? 'bg-transparent' : active ? 'bg-white' : 'bg-teal-600'}`} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <section className="overflow-hidden rounded-xl bg-surface">
            <div className="space-y-3 border-b border-line p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-semibold">{allDates ? 'All dates' : `${day === today ? 'Today' : selected.toLocaleDateString('en-GB', { ...zone, weekday: 'long' })}, ${shortDate(selected)}`}</h2>
                <label className="relative w-full sm:w-64">
                  <Search className="absolute left-3.5 top-3.5 size-4 text-ink-3" />
                  <input type="search" aria-label="Search visits" placeholder="Search by job, ID or address" value={search}
                    onChange={(e) => update({ search: e.target.value })} className="h-11 w-full rounded-lg border border-line bg-surface pl-10 pr-3 text-sm outline-none focus:border-ink focus:ring-4 focus:ring-black/5" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                {filters.map(({ id, label, match }) => (
                  <button key={id} aria-pressed={filter.id === id} onClick={() => update({ type: id === 'all' ? '' : id })}
                    className={`flex items-center justify-between gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${filter.id === id ? 'bg-ink text-white' : 'bg-muted text-ink-2 hover:bg-line'}`}>
                    {label}<span className="text-xs tabular-nums opacity-60">{tasks.filter(match).length}</span>
                  </button>
                ))}
              </div>
            </div>
            {!visible.length && (
              <div className="space-y-2 px-4 py-10 text-center">
                <CalendarDays className="mx-auto size-14 rounded-xl bg-page p-3 text-ink-2" />
                <h3 className="font-semibold">{filtered ? 'No matching visits' : 'No visits scheduled'}</h3>
                {!visits.length && <p className="text-sm text-ink-3">Your visits will appear here when your vendor schedules them.</p>}
                {filtered && <Button variant="link" onClick={() => update({ search: '', type: '' })}>Clear filters</Button>}
                {!allDates && visits.length > 0 && <Button variant="primary" onClick={() => update({ view: 'all' })}>Search all dates</Button>}
              </div>
            )}
            <div className="divide-y divide-line">
              {visible.map((visit) => <VisitRow key={visit.request + visit.kind} visit={visit} showDate={allDates} schedule={schedule} />)}
            </div>
          </section>
        </section>

        <aside className="min-w-0 space-y-5">
          <section className="space-y-3 rounded-xl bg-surface p-5 sm:p-6">
            <SectionTitle icon={CloudRain}>Weather inspections</SectionTitle>
            {(data.weather || []).filter(w => allDates || dayKey(w.at) === day || (w.demo && day === today)).map(w => (
              <Link key={w.id + w.phase} to={`/technician/weather?id=${w.id}&phase=${w.phase}`}
                className="block rounded-lg bg-page p-4 text-sm wrap-anywhere hover:bg-muted">
                <strong className="capitalize">{w.demo && 'Demo · '}{w.phase} {w.condition}</strong>
                <span className="block text-ink-2">{w.building}</span>
                <span className="text-xs text-ink-3">{shortDate(new Date(w.at))} · {time(w.at)}</span>
                <span className="mt-2 flex items-center gap-1 font-semibold text-primary">Open checklist <ChevronRight className="size-4" /></span>
              </Link>
            ))}
            <Link className="flex min-h-10 items-center justify-center gap-1 rounded-full bg-muted text-sm font-semibold transition-colors hover:bg-line" to="/technician/weather">
              All inspections &amp; reports <ChevronRight className="size-4" />
            </Link>
          </section>
          {!allDates && ongoing.length > 0 && (
            <section className="space-y-3 rounded-xl bg-surface p-5 sm:p-6">
              <SectionTitle icon={Wrench}>Ongoing repairs</SectionTitle>
              {ongoing.map((visit) => (
                <Link key={visit.request} to={`/technician/requests/${visit.request}/work`} state={{ schedule }}
                  className="block rounded-lg bg-page p-4 text-sm font-semibold wrap-anywhere hover:bg-muted">
                  <span className="block text-xs text-ink-3">{shortDate(new Date(visit.at))} · {visit.code}</span>
                  {visit.title} →
                </Link>
              ))}
            </section>
          )}
          {!allDates && nearby.length > 0 && <section className="rounded-xl bg-surface p-5 sm:p-6">
            <SectionTitle icon={CalendarClock}>{upcoming.length ? 'Coming up' : 'Recent visits'}</SectionTitle>
            <div className="mt-2 divide-y divide-line">
              {nearby.map((visit) => (
                <button key={visit.request + visit.kind} className="block w-full rounded-lg p-2.5 text-left text-sm transition-colors hover:bg-page" onClick={() => update({ day: dayKey(visit.at), search: '', type: '' })}>
                  <span className="text-xs font-medium text-ink-3">{shortDate(new Date(visit.at))} · {time(visit.at)} · <span className="capitalize">{visit.kind}</span></span>
                  <span className="mt-1 block font-medium wrap-anywhere">{visit.title}</span>
                </button>
              ))}
            </div>
          </section>}
          <section className="rounded-xl bg-surface p-5 sm:p-6">
            <SectionTitle icon={CalendarDays}>Google Calendar</SectionTitle>
            {connected ? (
              <>
                <p className={`my-4 flex items-start gap-2 text-sm ${pending ? 'text-warning' : 'text-success'}`}>
                  {pending ? <CalendarClock className="size-5 shrink-0" /> : <Check className="size-5" />}
                  {pending ? 'Some changes are waiting to sync.' : 'Connected · automatic sync on'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" loading={busy} onClick={() => handleCalendar(syncCalendar)}>
                    {!busy && <RefreshCw className="size-4" />} Sync now
                  </Button>
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => setDisconnecting(true)}>Disconnect</Button>
                </div>
              </>
            ) : (
              <>
                <p className="my-4 text-sm leading-6 text-ink-3">{configured ? 'Add your visits to your primary calendar. New visits and time changes sync automatically.' : 'Google Calendar setup is missing on the server. Your visits are still available here.'}</p>
                <Button className="w-full" disabled={!configured} loading={busy} onClick={() => handleCalendar(connectCalendar)}>Connect Google Calendar</Button>
              </>
            )}
          </section>
        </aside>
      </div>
      <Modal open={disconnecting} onClose={() => setDisconnecting(false)} title="Disconnect Google Calendar?" description="This removes synced FixFlow visits from Google Calendar. Your schedule stays in FixFlow.">
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDisconnecting(false)}>Keep connected</Button>
          <Button variant="danger" loading={busy} onClick={() => handleCalendar(disconnectCalendar)}>Disconnect</Button>
        </div>
      </Modal>
    </div>
  );
}
