import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CloudRain, Wind, Thermometer, CloudLightning, RefreshCw, MapPin, FlaskConical, CheckCircle2, CloudSun, CalendarDays, ChevronRight, ClipboardCheck, CircleAlert, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getInspections, saveLocation, checkWeather, demoWeather, inspectionAction } from '../api/inspections';
import { MAX_PHOTOS, MAX_PHOTO_MB } from '../constants';
import { INSPECTION_COLOURS } from '../constants/statusColours';
import Badge from '../components/Badge';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import Modal from '../components/Modal';
import Input from '../components/Input';
import PageHeader from '../components/PageHeader';
import Select from '../components/Select';
import Textarea from '../components/Textarea';

const icons = { 'Heavy rain': CloudRain, 'Strong wind': Wind, Thunderstorm: CloudLightning, 'Extreme heat': Thermometer };
const phases = ['before', 'after'];
const date = value => new Date(value).toLocaleString('en-GB', {
  timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
const panel = 'box p-5 sm:p-6';
const options = values => values.map(value => ({ value, label: value }));

function Forecast({ data, run, busy }) {
  const { forecast, point, building, demoEnabled, conditions } = data;
  const [location, setLocation] = useState(!point);
  const [demo, setDemo] = useState(false);
  const [condition, setCondition] = useState(conditions[0]);

  async function save(e) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    if (await run(() => saveLocation({ latitude: Number(fields.get('latitude')), longitude: Number(fields.get('longitude')) }))) {
      setLocation(false);
    }
  }

  const live = forecast?.checkedAt;
  const alerts = forecast?.alerts?.filter(condition => conditions.includes(condition)) || [];
  const metrics = [
    [CloudRain, 'Peak rain', forecast?.maxRain, 'mm/h'],
    [Wind, 'Wind gust', forecast?.maxWind, 'km/h'],
    [Thermometer, 'High temp', forecast?.maxHeat, '°C'],
  ];

  return (
    <section aria-label="Building forecast" className="space-y-3">
      <div className="overflow-hidden rounded-xl bg-primary text-white">
        <div className="forecast-summary grid items-center gap-6 p-6 sm:p-8">
          <div>
            <p className="flex items-center gap-2 text-sm text-white/90">
              <CloudSun className="size-5" /> 48-hour forecast
            </p>
            <h2 className="mt-1 text-xl font-semibold">{building}</h2>
            <button className="mt-2 flex items-center gap-1 text-xs text-white/90 underline underline-offset-4 hover:text-white"
              aria-expanded={location} onClick={() => { setLocation(!location); setDemo(false); }}>
              <MapPin className="size-3.5" /> {point ? (point.approximate ? 'Edit approximate location' : 'Edit location') : 'Set location'}
            </button>
          </div>
          {live ? (
            <div className="grid grid-cols-3 divide-x divide-white/20">
              {metrics.map(([Icon, title, value, unit]) => (
                <div key={title} className="text-center">
                  <Icon className="mx-auto mb-1 size-5 text-white/90" />
                  <p className="text-xs text-white/90">{title}</p>
                  <p className="mt-1 text-xl font-semibold sm:text-2xl">{value} <span className="text-xs font-normal">{unit}</span></p>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-white/90">{point ? 'Check the weather to load the first forecast.' : 'Save the building location to enable forecasts.'}</p>}
          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
            <Button variant="secondary" onClick={() => run(checkWeather)} disabled={!point || busy}>
              <RefreshCw className="size-4" /> Check Weather Now
            </Button>
            {demoEnabled && <button type="button" aria-expanded={demo} onClick={() => { setDemo(!demo); setLocation(false); }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/30 px-5 font-semibold hover:bg-white/15">
              <FlaskConical className="size-4" /> Demo Weather
            </button>}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white/10 px-6 py-3 text-xs text-white/90 sm:px-8">
          {live && <span className="flex items-center gap-2 font-medium text-white">
            {alerts.length ? <CircleAlert className="size-4 shrink-0 text-amber-300" /> : <CheckCircle2 className="size-4 text-teal-300" />}
            {alerts.length ? alerts.join(' · ') : 'No forecast alerts'}
          </span>}
          <span><a href="https://www.weatherapi.com/" target="_blank" rel="noreferrer" className="underline">WeatherAPI.com</a>
            {live && ' · Updated ' + date(live)} · Every 3 hours</span>
        </div>
      </div>
      {location && <form onSubmit={save} className={panel + ' flex flex-wrap items-end gap-3'}>
        <Input name="latitude" label="Latitude" className="min-w-0 flex-1 basis-40" required type="number" step="any" min="-90" max="90" defaultValue={point?.latitude} />
        <Input name="longitude" label="Longitude" className="min-w-0 flex-1 basis-40" required type="number" step="any" min="-180" max="180" defaultValue={point?.longitude} />
        <Button disabled={busy}>Save location</Button>
      </form>}
      {demo && <div className={panel + ' space-y-3'}>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Choose a demo condition</h2>
          <Button variant="ghost" size="icon" aria-label="Close demo" onClick={() => setDemo(false)}><X className="size-4" /></Button>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {conditions.map(value => {
            const Icon = icons[value];
            return <button key={value} aria-pressed={value === condition} onClick={() => setCondition(value)}
              className="flex flex-col items-center justify-center gap-2 rounded-lg border p-3 text-sm font-semibold hover:bg-page aria-pressed:border-primary aria-pressed:bg-primary-soft sm:flex-row">
              <Icon className="size-5" />{value}</button>;
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-3">Both checks will be available immediately. The live forecast stays unchanged.</p>
          <Button disabled={busy} onClick={async () => { if (await run(() => demoWeather(condition))) setDemo(false); }}>Create demo inspection</Button>
        </div>
      </div>}
    </section>
  );
}

function Checklist({ alert, phase, inspectors, assets, run, busy, onEdit }) {
  const stage = alert[phase];
  const [inspector, setInspector] = useState(stage.technician?._id || '');
  const manager = Boolean(inspectors);
  const editing = !manager && !stage.submittedAt;
  const canManage = manager && !alert.before.submittedAt && !alert.after.submittedAt;
  const action = (name, body) => run(() => inspectionAction(alert._id, phase, name, body));
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);
  async function confirmAction(e) {
    e.preventDefault();
    const text = e.currentTarget.elements.entry?.value.trim();
    if (dialog.field && !text) return toast.error('Enter ' + dialog.field.toLowerCase());
    if (await dialog.save(text, e.currentTarget.elements.assetId?.value)) close();
  }
  const waiting = !alert.demo && phase === 'after' && Date.now() < new Date(alert.endsAt);
  const [conditions, setConditions] = useState({});

  const [damageOnly, setDamageOnly] = useState(false);
  const damaged = stage.findings.filter(f => f.condition === 'Damaged');
  const [notes, setNotes] = useState({});
  const completed = alert.items.filter(item => conditions[item._id] && (conditions[item._id] === 'Good' || notes[item._id]?.trim())).length;
  const items = damageOnly ? alert.items.filter(item => damaged.some(f => f.item === item._id)) : alert.items;

  function submit(e) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const body = new FormData();
    const rows = alert.items.map(({ _id }) => {
      for (const file of fields.getAll('photos-' + _id)) {
        if (file.size) body.append('photos', file, _id + '.' + file.name.split('.').pop());
      }
      return { item: _id, condition: conditions[_id], notes: fields.get('notes-' + _id) };
    });
    if (body.getAll('photos').length > MAX_PHOTOS) return toast.error(`Choose up to ${MAX_PHOTOS} photos per report`);
    body.append('findings', JSON.stringify(rows));
    action('report', body);
  }

  return (
    <div className="space-y-4">
      {dialog && <Modal open title={dialog.title} description={dialog.description} onClose={close}
        icon={dialog.add ? <ClipboardCheck className="size-10 rounded-lg bg-progress-soft p-2 text-progress" /> :
          <CircleAlert className="size-10 rounded-lg bg-danger-soft p-2 text-danger" />}>
        <form onSubmit={confirmAction} className="space-y-5" onKeyDown={e => e.key === 'Escape' && close()}>
          {dialog.field && <Input autoFocus name="entry" label={dialog.field} required maxLength={300} />}
          {dialog.add && <Select name="assetId" label="Related asset (optional)" placeholder="No related asset" options={assets} />}
          <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
            <Button type="button" variant="secondary" autoFocus={!dialog.field} onClick={close}>Go back</Button>
            <Button type="submit" variant={dialog.add ? 'primary' : 'danger'} loading={busy}>{dialog.title}</Button>
          </div>
        </form>
      </Modal>}
      {manager && !stage.submittedAt ? (
        <div className="flex flex-wrap items-end gap-3 rounded-lg bg-page p-4">
          <Select label={phase === 'before' ? 'Inspector for the preparation check' : 'Inspector for the damage check'} name="inspector" className="min-w-0 flex-1 basis-48" placeholder="Choose technician" value={inspector}
            onChange={e => setInspector(e.target.value)} options={inspectors.map(t => ({ value: t._id, label: t.name + (t.skills?.length ? ' - ' + t.skills.join(', ') : '') }))} />
          <Button disabled={busy || !inspector || stage.technician?._id === inspector} onClick={() => action('assign', { technician: inspector })}>
            {stage.technician ? 'Reassign' : 'Assign inspector'}
          </Button>
        </div>
      ) : stage.submittedAt && <p className="text-sm font-medium">Submitted by {stage.technician?.name} · {date(stage.submittedAt)}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold"><ClipboardCheck className="size-4 text-primary" />
          {stage.submittedAt ? 'Findings' : 'Checklist'} ({alert.items.length})
        </h3>
        {canManage && <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={busy} onClick={() => setDialog({
            title: 'Add item', add: true, field: 'Checklist item', description: 'This item will appear on both the before and after checklists.',
            save: (label, assetId) => action('items', { label, assetId }),
          })}>+ Add item</Button>
          <Button size="sm" variant="secondary" className="border border-danger" disabled={busy} onClick={() => setDialog({
            title: 'Cancel inspection', description: 'Both checks will be removed from technician schedules. This cannot be undone.',
            save: () => action('cancel'),
          })}>Cancel inspection</Button>
        </div>}
        {editing && <Button size="sm" variant="secondary" className="border border-ink-2" disabled={busy} onClick={() => setDialog({
          title: 'Decline inspection', field: 'Reason', description: 'Your manager will receive your reason. Unsaved findings will be lost.',
          save: reason => action('decline', { reason }),
        })}>Decline inspection</Button>}
        {stage.submittedAt && (damaged.length ?
          <button className="rounded-full bg-danger-soft px-3 py-1 text-sm font-medium text-danger" aria-pressed={damageOnly} onClick={() => setDamageOnly(!damageOnly)}>
            {damageOnly ? 'Show all findings' : 'Show damage (' + damaged.length + ')'}
          </button> : <span className="text-sm text-ink-3">No damage reported</span>)}
      </div>
      {editing && <div className="space-y-2">
        <p className="text-sm font-medium">{completed} of {alert.items.length} complete</p>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-all" style={{ width: 100 * completed / alert.items.length + '%' }} />
        </div>
        <p className="text-xs text-ink-3">Add notes for damaged or skipped items. Up to {MAX_PHOTOS} photos per report, {MAX_PHOTO_MB} MB each.</p>
      </div>}
      <form onSubmit={submit} onChange={() => onEdit(true)}>
        <ol className="divide-y divide-line border-y border-line">
          {items.map((item, index) => {
            const finding = stage.findings?.find(f => f.item === item._id);
            const notesRequired = Boolean(conditions[item._id]) && conditions[item._id] !== 'Good';
            return (
              <li key={item._id} className="space-y-2 py-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-start gap-2 font-semibold">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-xs text-ink-3">{index + 1}</span>
                    {item.label}
                  </h4>
                  {canManage && alert.items.length > 1 && <button type="button" disabled={busy} className="font-semibold text-danger hover:underline"
                    onClick={() => setDialog({ title: 'Remove item', description: `Remove “${item.label}” from both checklists?`,
                      save: () => action('items', { removeId: item._id }) })}>
                    Remove
                  </button>}
                  {finding && <strong className={finding.condition === 'Damaged' ? 'text-danger' : 'text-ink-2'}>{finding.condition}</strong>}
                </div>
                {item.previousJobs > 0 && <div className="flex flex-wrap items-center gap-2 text-xs sm:ml-7">
                  <span className="rounded-full bg-warning-soft px-2.5 py-1 font-medium text-warning">High priority</span>
                  <span className="text-ink-3">{item.previousJobs} previous {item.previousJobs === 1 ? 'job' : 'jobs'} · {item.lastIssue}</span>
                </div>}
                {editing && (
                  <div className="space-y-2">
                    <Select name={'condition-' + item._id} aria-label={'Condition for ' + item.label} required placeholder="Select condition"
                      options={options(['Good', 'Damaged', 'Not checked'])} value={conditions[item._id] || ''}
                      onChange={e => setConditions({ ...conditions, [item._id]: e.target.value })} />
                    <Textarea name={'notes-' + item._id} aria-label={'Notes for ' + item.label} rows={2} maxLength={700}
                      onChange={e => setNotes({ ...notes, [item._id]: e.target.value })}
                      placeholder={notesRequired ? 'Describe findings or why this was skipped' : 'Optional notes'} required={notesRequired} />
                    <input type="file" aria-label={'Photos for ' + item.label} name={'photos-' + item._id} multiple accept="image/png,image/jpeg,image/webp"
                      className="w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-muted file:px-4 file:py-2 file:font-semibold file:text-ink" />
                  </div>
                )}
                {finding && (
                  <>
                    <p className="whitespace-pre-wrap">{finding.notes}</p>
                    <div className="flex flex-wrap gap-2">
                      {finding.photos.map(photo => <a key={photo.publicId} href={photo.url} target="_blank" rel="noreferrer">
                        <img src={photo.url} alt={item.label} className="size-20 rounded-lg object-cover" /></a>)}
                    </div>
                    {manager && finding.condition === 'Damaged' && (finding.request ?
                      <Link className="font-semibold text-primary" to={'/manager/requests/' + finding.request._id}>
                        {finding.request.code} · {finding.request.status} →
                      </Link> :
                      <Button type="button" size="sm" disabled={busy} onClick={() => action('damage/' + finding.item)}>Create request</Button>)}
                  </>
                )}
              </li>
            );
          })}
        </ol>
        {editing && <Button className="mt-4" disabled={busy || waiting}>{waiting ? 'Available after ' + date(alert.endsAt) : 'Submit report'}</Button>}
      </form>
      {stage.reviewedAt ? <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2 className="size-4" /> Reviewed {date(stage.reviewedAt)}</p>
        : manager && stage.submittedAt && <Button disabled={busy} onClick={() => action('review')}>Mark reviewed</Button>}
    </div>
  );
}

function status(stage) {
  if (stage.reviewedAt) return 'Reviewed';
  if (stage.submittedAt) return 'Reported';
  return stage.technician ? 'Assigned' : 'Unassigned';
}

function nextStep(alert, manager) {
  if (alert.cancelledAt) return 'Cancelled';
  const stages = phases.map(p => alert[p]).filter(Boolean);
  if (manager && stages.some(s => s.submittedAt && !s.reviewedAt)) return 'Review report';
  if (manager && stages.some(s => !s.technician)) return 'Assign inspector';
  if (stages.some(s => !s.submittedAt)) return manager ? 'Awaiting report' : 'Check pending';
  return stages.every(s => s.reviewedAt) ? 'Reviewed' : 'Submitted';
}

function History({ alerts, visible, selected, manager, select, filter, setFilter }) {
  return (
    <aside className={alerts.length > 1 ? 'min-w-0' : 'hidden lg:block'}>
      {alerts.length > 1 && <Select className="lg:hidden" name="inspection" label="Choose inspection"
        value={selected?._id || ''} placeholder={selected ? undefined : 'Select inspection'}
        onChange={e => select(alerts.find(a => a._id === e.target.value))}
        options={alerts.map(a => ({ value: a._id, label: [a.demo ? 'Demo' : 'Live', a.condition, date(a.startsAt), !manager && a.building?.name, nextStep(a, manager)].filter(Boolean).join(' · ') }))} />}
      <div className="hidden overflow-hidden box lg:block">
        <div className="space-y-3 p-4">
          <h2 className="flex items-center justify-between font-semibold">Inspections
            <span className="text-xs font-normal text-ink-3">{visible.length} of {alerts.length}</span>
          </h2>
          <div className="flex gap-1 rounded-full bg-muted p-1">
            {['All', 'Live', 'Demo'].map(label => (
              <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}
                className="flex-1 rounded-full py-1.5 text-sm font-semibold text-ink-3 aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm">{label}</button>
            ))}
          </div>
        </div>
        <div className="max-h-[68vh] space-y-2 overflow-y-auto px-4 pb-4">
          {!visible.length && <p className="text-sm text-ink-3">No {filter.toLowerCase()} inspections.</p>}
          {visible.map(a => {
            const Icon = icons[a.condition];
            const next = nextStep(a, manager);
            return (
              <button key={a._id} aria-pressed={selected._id === a._id} onClick={() => select(a)}
                className="w-full rounded-lg border p-4 text-left text-sm hover:bg-page aria-pressed:border-primary aria-pressed:bg-primary-soft">
                <span className="flex items-center gap-2 font-semibold">
                  <Icon className="size-4 text-primary" />{a.condition}
                  {a.demo && <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-medium text-warning">Demo</span>}
                  <ChevronRight className="ml-auto size-4 text-ink-3" />
                </span>
                {!manager && <span className="mt-2 block truncate text-xs">{a.building?.name}</span>}
                <span className="mt-1.5 block text-xs text-ink-3">{date(a.startsAt)}</span>
                <span className="mt-2 flex items-center justify-between text-xs">
                  <span className={next === 'Reviewed' ? 'font-medium text-success' : 'font-medium text-ink-2'}>{next}</span>
                  <span className="text-ink-3">{a.items.length} {a.items.length === 1 ? 'check' : 'checks'}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

function PhasePicker({ alert, phase, select }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {phases.filter(p => alert[p]).map(p => {
        const stage = alert[p];
        const label = status(stage);
        return (
          <button key={p} aria-pressed={phase === p} onClick={() => select(p)}
            className="rounded-lg border p-4 text-left text-sm hover:bg-page aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:ring-1 aria-pressed:ring-primary">
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{p === 'before' ? 'Before' : 'After'} {alert.condition.toLowerCase()}</span>
              <Badge colour={INSPECTION_COLOURS[label]}>{label}</Badge>
            </span>
            <span className="mt-1.5 block text-xs text-ink-2">{p === 'before' ? 'Check readiness and existing issues' : 'Check for new damage'}</span>
            <span className="mt-2 block text-xs font-medium text-ink-3">{stage.technician?.name || 'No inspector selected'}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function WeatherInspection() {
  const { user } = useAuth();
  const manager = user.role === 'manager';
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [filter, setFilter] = useState('All');
  const [busy, setBusy] = useState(false);

  function choose(id, phase) {
    if (busy || !id || (id === alert?._id && !phase)) return;
    if (dirty && !window.confirm('Discard the unsaved findings and photos for this check?')) return;
    setDirty(false);
    if (!visible.some(a => a._id === id)) setFilter('All');
    setParams(phase ? { id, phase } : { id });
  }

  async function load() {
    try {
      const response = await getInspections();
      setData(response.data);
      setError('');
    } catch (err) { setError(err.message); }
  }
  useEffect(() => { load(); }, []);

  async function run(operation) {
    setBusy(true);
    try {
      const result = await operation();
      setDirty(false);
      toast.success(result.message);
      await load();
      if (alert && !result.data) {
        setParams({ id: alert._id, phase }, { replace: true });
      }
      if (result.data) {
        setFilter('All');
        setParams({ id: result.data });
      }
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally { setBusy(false); }
  }

  if (error) return <EmptyState title="Cannot load inspections" text={error} action={<Button onClick={load}>Retry</Button>} />;
  if (!data) return <Loader />;
  const visible = data.alerts.filter(a => filter === 'All' || (filter === 'Demo' ? a.demo : !a.demo));
  const alert = visible.find(a => a._id === params.get('id')) || visible[0];
  const available = phases.filter(p => alert?.[p]);
  const phase = available.includes(params.get('phase')) ? params.get('phase') :
    available.find(p => manager && alert[p].submittedAt && !alert[p].reviewedAt) ||
    available.find(p => !alert[p].submittedAt) || available[0];
  const Icon = icons[alert?.condition];

  return (
    <div className="space-y-5 wrap-anywhere">
      <PageHeader title="Weather inspections" back={manager ? undefined : { to: '/technician/daily-task', label: 'My schedule' }}
        subtitle={manager ? 'Assign inspectors, review findings and request repairs.' : 'Open a check to record findings or view a past report.'}
        action={<Button variant="secondary" size="sm" disabled={busy || dirty} onClick={load}><RefreshCw className="size-4" /> Refresh</Button>} />
      {manager && <Forecast data={data} run={run} busy={busy} />}
      {busy && <p role="status" className="text-sm text-primary">Updating…</p>}
      {!data.alerts.length ? <EmptyState title="No inspections yet" text={manager ? 'New weather alerts will appear here.' : 'Your assigned inspections will appear here.'} /> : (
        <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <History alerts={data.alerts} visible={visible} selected={alert} manager={manager}
            filter={filter} select={a => choose(a?._id)} setFilter={value => {
              if (value === filter || busy) return;
              if (dirty && !window.confirm('Discard unsaved findings and photos to change the filter?')) return;
              setDirty(false);
              setFilter(value);
            }} />
          {!alert ? <EmptyState title="No matching inspections" text="Choose All to see the full history." /> : (
            <section className={panel + ' min-w-0 space-y-5'}>
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-page p-3 text-ink-2"><Icon className="size-6" /></div>
                <div>
                  <h2 className="text-lg font-semibold">{alert.demo && <span className="text-warning">Demo · </span>}{alert.condition}</h2>
                  {!manager && <p className="text-sm">{alert.building?.name} · {alert.building?.address}</p>}
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-ink-3"><CalendarDays className="size-4 shrink-0" />
                    {date(alert.startsAt)} – {date(alert.endsAt)} · Dhaka time
                  </p>
                </div>
              </div>
              {alert.cancelledAt ? <p className="rounded-lg bg-page p-4 font-medium">Inspection cancelled · {date(alert.cancelledAt)}</p> : <>
              <PhasePicker alert={alert} phase={phase} select={p => { if (p !== phase) choose(alert._id, p); }} />
              {alert.demo && <p className="text-xs text-ink-3">{manager ? 'Demo reports are saved. Repair requests enter your regular queue with a demo label.' : 'For this demo, you can submit either check immediately.'}</p>}
              <Checklist key={alert._id + phase + alert[phase].technician?._id} alert={alert} phase={phase} inspectors={data.inspectors} assets={data.assets} onEdit={setDirty} run={run} busy={busy} />
              </>}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
