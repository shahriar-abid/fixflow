import { TechnicianHeader, SectionTitle } from './TechnicianUI';
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, Clock3, Save, Send, Camera, CheckCircle2, ClipboardList, History, Package, Play, Plus, Trash2, Wrench, X } from 'lucide-react';
import toast from 'react-hot-toast';

import { getWork, updateWork } from '../../api/dispatch';
import { REQUEST_STATUS as S } from '../../constants';
import { formatDateTime } from '../../lib/format';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import StatusBadge from '../../components/StatusBadge';
import Textarea from '../../components/Textarea';
import { formatVisit } from './VisitPanel';

const card = 'space-y-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5';
const stages = ['before', 'after'];

function duration(ms) {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor(ms / 60000) % 60;
  const seconds = Math.floor(ms / 1000) % 60;
  return [hours && `${hours} h`, minutes && `${minutes} min`, seconds && `${seconds} sec`].filter(Boolean).join(' ') || '0 min';
}

function serverNow(data) {
  return Date.parse(data.serverTime) + Math.max(0, performance.now() - data.receivedAt);
}

function StartWork({ data, busy, onStart }) {
  const [early, setEarly] = useState(() => serverNow(data) < Date.parse(data.visit.at));
  useEffect(() => {
    if (!early) return;
    const check = setInterval(() => setEarly(serverNow(data) < Date.parse(data.visit.at)), 1000);
    return () => clearInterval(check);
  }, [data, early]);

  return (
    <section className={card}>
      <SectionTitle icon={Wrench}>Repair progress</SectionTitle>
      <p className="text-sm text-ink-3">Start work to record updates, time spent and parts used.</p>
      <Button className="h-12! w-full rounded-xl! bg-teal-700! font-semibold! shadow-sm hover:bg-teal-800!" disabled={early && !data.allowEarlyStart} loading={busy} onClick={onStart}>
        <Play className="size-4" />Start work
      </Button>
      {early && (
        <p className="text-sm text-ink-3">
          {data.allowEarlyStart ? 'You can record progress now and submit the report when the visit begins.' : 'You can start when the scheduled visit begins.'}
        </p>
      )}
    </section>
  );
}

function Log({ updates }) {
  return (
    <ol className="max-h-72 space-y-3 overflow-auto text-sm">
      {[...updates].reverse().map((entry) => (
        <li key={entry._id} className={`rounded-r-lg border-l-[3px] p-3 ${entry.technicianNote ? "border-teal-500 bg-teal-50" : "border-blue-300 bg-page"}`}>
          <p className="wrap-anywhere whitespace-pre-line">{entry.note}</p>
          <p className="mt-1 text-xs text-ink-3">{entry.technicianNote ? 'Technician' : 'System'} · {formatDateTime(entry.at)}</p>
        </li>
      ))}
    </ol>
  );
}

function Photo({ photo, stage, onRemove }) {
  const [url, setUrl] = useState(photo.url);
  useEffect(() => {
    if (photo.url) return;
    const preview = URL.createObjectURL(photo);
    setUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [photo]);
  return (
    <div className="relative">
      <a href={url} target="_blank" rel="noreferrer">
        <img src={url} alt={`${stage} repair`} className="size-20 rounded-lg border border-line object-cover" />
      </a>
      {onRemove && (
        <button type="button" className="absolute right-1 top-1 rounded-full bg-surface p-1 shadow" onClick={onRemove} aria-label={`Remove ${stage} photo`}>
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

function Photos({ photos, onChange }) {
  function addFiles(stage, files) {
    const next = [...photos[stage], ...files];
    if (next.length > 5) return toast.error('Add up to five photos in each group.');
    if (files.some((file) => file.size > 5 * 1024 * 1024)) return toast.error('Each photo must be 5 MB or smaller.');
    onChange(stage, next);
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {stages.filter((stage) => onChange || photos[stage].length).map((stage) => (
        <div key={stage} className="space-y-2">
          <h3 className="text-sm font-medium capitalize">{stage} repair</h3>
          <div className="flex flex-wrap gap-2">
            {photos[stage].map((photo, i) => (
              <Photo key={photo.publicId || photo.name + i} stage={stage} photo={photo}
                onRemove={onChange && (() => onChange(stage, photos[stage].filter((_, index) => i !== index)))} />
            ))}
          </div>
          {onChange && photos[stage].length < 5 && (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-primary-soft py-6 text-sm font-semibold text-primary-dark transition hover:border-primary hover:bg-blue-100 focus-within:ring-2">
              <Camera className="size-4" /> Add {stage} photos
              <input type="file" className="sr-only" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => {
                addFiles(stage, Array.from(e.target.files));
                e.target.value = '';
              }} />
            </label>
          )}
        </div>
      ))}
    </div>
  );
}

function Parts({ rows, inventory, onChange }) {
  const building = Boolean(inventory);
  const title = building ? 'Building stock' : 'Parts you brought';
  function edit(index, values) {
    onChange(rows.map((row, i) => i === index ? { ...row, ...values } : row));
  }
  const empty = building ? { part: '', quantity: 1 } : { name: '', quantity: 1, unitCost: 0 };
  return (
    <section className="space-y-2 border-t border-line pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <Button type="button" variant="secondary" className="border-blue-200! bg-primary-soft! text-primary-dark! hover:bg-blue-100!" aria-label={`Add to ${title}`} disabled={building && rows.length >= inventory.length} onClick={() => onChange([...rows, empty])}>
          <Plus className="size-4" />Add part
        </Button>
      </div>
      <p className="text-sm text-ink-3">{building ? 'Stock is deducted when you submit for verification.' : 'Record the actual unit cost. Use Costs to request any additional payment.'}</p>
      {building && !inventory.length && <p className="text-sm">No parts are listed for this building.</p>}
      {rows.map((row, i) => {
        const part = inventory?.find((item) => item._id === row.part);
        return (
          <div key={i} className="rounded-lg bg-page p-3">
            <div className="flex flex-wrap items-end gap-2">
              {building ? (
                <Select label="Spare part" name={`stock-${i}`} className="w-full min-w-0 sm:w-auto sm:flex-1" value={row.part}
                  placeholder="Select a part" required onChange={(e) => edit(i, { part: e.target.value })}
                  options={inventory.filter((item) => item._id === row.part || !rows.some((r) => r.part === item._id))
                    .map((item) => ({ value: item._id, label: `${item.name} · ${item.stock} left` }))} />
              ) : (
                <Input label="Part name" name={`name-${i}`} className="w-full sm:w-auto sm:flex-1" required maxLength={80}
                  value={row.name} onChange={(e) => edit(i, { name: e.target.value })} />
              )}
              <Input label="Quantity" name={`qty-${building}-${i}`} type="number" className="w-20" min={1} required value={row.quantity} onChange={(e) => edit(i, { quantity: e.target.value })} />
              {!building && <Input label="Unit cost (৳)" name={`cost-${i}`} type="number" className="w-28" min={0} required value={row.unitCost} onChange={(e) => edit(i, { unitCost: e.target.value })} />}
              <Button type="button" variant="ghost" size="icon" aria-label="Remove part" onClick={() => onChange(rows.filter((_, index) => index !== i))}><Trash2 className="size-4 text-danger" /></Button>
            </div>
            {part && <p className={`mt-2 text-xs ${row.quantity > part.stock ? 'text-danger' : 'text-ink-3'}`}>{part.stock} available · {row.quantity > part.stock ? 'Insufficient stock' : `${part.stock - row.quantity} remaining after submission`}</p>}
            {!building && <p className="mt-2 text-xs text-ink-3">Total ৳{row.unitCost * row.quantity}</p>}
          </div>
        );
      })}
    </section>
  );
}

export function WorkReport({ work }) {
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-5 text-success" />Repair report</h2>
      <p className="text-sm text-ink-3">Submitted {formatDateTime(work.submittedAt)} · Labour time {duration(work.labourMs)}</p>
      <div className="space-y-3 text-sm wrap-anywhere">
        <p className="whitespace-pre-line"><strong className="block">Diagnosis</strong>{work.diagnosis}</p>
        <p className="whitespace-pre-line"><strong className="block">Completion notes</strong>{work.completionNotes}</p>
        <div><strong>Building parts used</strong>
          {!work.buildingParts.length && <p>None</p>}
          {work.buildingParts.map((part) => <p key={part._id}>{part.name} × {part.quantity}</p>)}
        </div>
        <div><strong>Technician’s parts</strong>
          {!work.broughtParts.length && <p>None</p>}
          {work.broughtParts.map((part) => <p key={part._id}>{part.name} × {part.quantity} · ৳{part.quantity * part.unitCost}</p>)}
        </div>
      </div>
      {(work.before.length > 0 || work.after.length > 0) && <Photos photos={work} />}
      <h3 className="font-semibold">Work log</h3>
      <Log updates={work.updates} />
    </section>
  );
}

function draftFrom(work) {
  const totalMinutes = Math.round(work.labourMs / 60000);
  return {
    labourHours: Math.floor(totalMinutes / 60) || '', labourMinutes: totalMinutes % 60 || '',
    diagnosis: work.diagnosis, progress: '', completionNotes: work.completionNotes || '',
    buildingParts: work.buildingParts, broughtParts: work.broughtParts, before: work.before, after: work.after,
  };
}

function makeReport(work, draft) {
  const body = new FormData();
  const removed = [];
  for (const stage of stages) {
    for (const photo of work[stage]) {
      if (!draft[stage].some((item) => item.publicId === photo.publicId)) removed.push(photo.publicId);
    }
    for (const file of draft[stage]) {
      if (file instanceof File) body.append(stage, file);
    }
  }
  body.set('version', work.version);
  body.set('details', JSON.stringify({
    labourHours: Number(draft.labourHours), labourMinutes: Number(draft.labourMinutes),
    diagnosis: draft.diagnosis, progress: draft.progress, completionNotes: draft.completionNotes, removed,
    buildingParts: draft.buildingParts.map(({ part, quantity }) => ({ part, quantity: Number(quantity) })),
    broughtParts: draft.broughtParts.map(({ name, quantity, unitCost }) => ({ name, quantity: Number(quantity), unitCost: Number(unitCost) })),
  }));
  return body;
}

export default function WorkProgress() {
  const { id } = useParams();
  const { state } = useLocation();
  const schedule = '/technician/daily-task' + (state?.schedule ? '?' + state.schedule : '');
  const [dirty, setDirty] = useState(false);
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    let active = true;
    window.scrollTo(0, 0);
    setDirty(false);
    setData(null);
    setError('');
    getWork(id).then(({ data }) => {
      if (!active) return;
      setData({ ...data, receivedAt: performance.now() });
      setDraft(data.work ? draftFrom(data.work) : null);
    }).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!dirty) return;
    function warn(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function change(field, value) {
    setDirty(true);
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  async function perform(action) {
    setBusy(action);
    try {
      const editing = action === 'save' || action === 'submit';
      const body = editing ? makeReport(data.work, draft) : { version: data.work?.version || 0 };
      const res = await updateWork(id, action, body);
      setData({ ...data, ...res.data, receivedAt: performance.now() });
      setDraft(draftFrom(res.data.work));
      setDirty(false);
      if (editing) toast.success(action === 'save' ? 'Draft saved' : 'Report sent to the resident');
    } catch (err) {
      toast.error(err.errors?.[0]?.message || err.message);
    } finally {
      setBusy('');
      setConfirm(false);
    }
  }

  function review(e) {
    e.preventDefault();
    if (serverNow(data) < Date.parse(data.visit.at)) return toast.error('You can submit the report when the scheduled visit begins');
    if (!draft.diagnosis.trim() || !draft.completionNotes.trim()) return toast.error('Enter the diagnosis and completion notes.');
    if (!Number(draft.labourHours) && !Number(draft.labourMinutes)) return toast.error('Enter the time spent on the repair.');
    setConfirm(true);
  }

  if (error) return <EmptyState title="Could not open the repair" text={error} action={<Link to={schedule}>Back to My schedule</Link>} />;
  if (!data) return <Loader />;
  const { work, status } = data;
  const editable = [S.REPAIR_SCHEDULED, S.IN_PROGRESS].includes(status) && !work?.submittedAt;
  return (
    <div className="space-y-5">
      <Link to={schedule} className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-ink-2 shadow-sm transition hover:bg-primary-soft hover:text-primary"
        onClick={(e) => { if (dirty && !window.confirm('Leave without saving your changes?')) e.preventDefault(); }}>
        <ArrowLeft className="size-4" /> My schedule
      </Link>
      <TechnicianHeader icon={Wrench} title={data.title}
        subtitle={<span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold">{data.code} · {editable && work ? 'Update progress' : 'Repair report'}</span>
          <span className="inline-flex items-center gap-1.5"><CalendarClock className="size-4 shrink-0" />{formatVisit(data.visit)}</span>
        </span>}>
        <StatusBadge status={status} />
      </TechnicianHeader>
      {!editable ? (
        work?.submittedAt ? <WorkReport work={work} /> : <EmptyState title="No work report recorded" text="See the request timeline for earlier work." action={<Link to={`/technician/requests/${id}`}>View request</Link>} />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <aside className={work ? 'order-last min-w-0 space-y-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1' : 'min-w-0'}>
            <section className={card}>
              <SectionTitle icon={ClipboardList} tone="bg-indigo-50 text-indigo-700">Reported issue</SectionTitle>
              <p className="whitespace-pre-line text-sm text-ink-2 wrap-anywhere">{data.description}</p>
              {!work && <p className="rounded-lg bg-page p-3 text-sm wrap-anywhere"><strong className="mb-1 block">Diagnosis from accepted quote</strong>{data.diagnosis}</p>}
              <div className="flex flex-wrap gap-2 text-sm font-semibold text-primary-dark [&>a]:rounded-lg [&>a]:bg-primary-soft [&>a]:px-3 [&>a]:py-2 [&>a:hover]:bg-blue-100">
                <Link to={`/technician/requests/${id}`} target="_blank" rel="noreferrer">Request details ↗</Link>
                <Link to={`/technician/costs/${id}`} target="_blank" rel="noreferrer">Costs ↗</Link>
              </div>
            </section>
            {work && (
              <section className={card}>
                <SectionTitle icon={History} tone="bg-slate-100 text-slate-700">Work log</SectionTitle>
                <Log updates={work.updates} />
              </section>
            )}
          </aside>
          {!work ? (
            <StartWork data={data} busy={Boolean(busy)} onStart={() => perform('start')} />
          ) : draft && (
            <form className="min-w-0 lg:col-start-1 lg:row-start-1" onSubmit={review}>
              <fieldset disabled={Boolean(busy)} className="min-w-0 space-y-4 [&_textarea:focus]:ring-2 [&_textarea:focus]:ring-blue-100 [&_input:focus]:ring-2 [&_input:focus]:ring-blue-100">
                <section className={card}>
                  <SectionTitle icon={Wrench} tone="bg-teal-50 text-teal-700">Repair progress</SectionTitle>
                  <Textarea name="progress" label="New progress update" placeholder="What have you done since the last update?" rows={2} maxLength={500} value={draft.progress} onChange={(e) => change('progress', e.target.value)} />
                  <p className="text-xs text-ink-3">Saving the draft adds this update to your work log.</p>
                  <Textarea name="diagnosis" label="Diagnosis" rows={2} maxLength={1000} value={draft.diagnosis} onChange={(e) => change('diagnosis', e.target.value)} />
                  <fieldset className="flex flex-wrap items-end gap-3 rounded-xl bg-teal-50 p-4">
                    <div className="flex min-w-36 flex-1 items-center gap-2 self-center text-sm font-semibold text-teal-900"><Clock3 className="size-5" /> Total time spent</div>
                    <div className="grid w-full grid-cols-2 gap-3 sm:w-52">
                      <Input label="Hours" name="labourHours" type="number" min={0} step={1} placeholder="0" className="min-w-0"
                        value={draft.labourHours} onChange={(e) => change('labourHours', e.target.value)} />
                      <Input label="Minutes" name="labourMinutes" type="number" min={0} max={59} step={1} placeholder="0" className="min-w-0"
                        value={draft.labourMinutes} onChange={(e) => change('labourMinutes', e.target.value)} />
                    </div>
                  </fieldset>
                </section>
                <section className={card}>
                  <SectionTitle icon={Package} tone="bg-amber-50 text-amber-800">Parts used</SectionTitle>
                  <Parts rows={draft.buildingParts} inventory={data.inventory} onChange={(rows) => change('buildingParts', rows)} />
                  <Parts rows={draft.broughtParts} onChange={(rows) => change('broughtParts', rows)} />
                </section>
                <section className={card}>
                  <SectionTitle icon={Camera} tone="bg-violet-50 text-violet-700">Repair photos</SectionTitle>
                  <p className="text-sm text-ink-3">Up to 5 photos per group. JPG, PNG or WebP up to 5 MB each.</p>
                  <Photos photos={draft} onChange={change} />
                </section>
                <section className={card}>
                  <Textarea name="completionNotes" label="Completion notes" rows={3} maxLength={1500} placeholder="What was repaired and how did you test it?" value={draft.completionNotes} onChange={(e) => change('completionNotes', e.target.value)} />
                </section>
                <div className="sticky bottom-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_4px_24px_#0f172a1a] sm:p-4">
                  <span className="mr-auto flex items-center gap-2 text-xs font-medium text-ink-2" role="status">
                    <span className={`size-2 rounded-full ${dirty ? 'bg-amber-500' : 'bg-teal-600'}`} />
                    {dirty ? 'Unsaved changes' : work.version > 1 ? 'Draft saved' : 'Work started'}
                  </span>
                  <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                    <Button type="button" variant="secondary" className="h-11! flex-auto rounded-xl! border-blue-200! bg-primary-soft! px-2! font-semibold! text-primary-dark! hover:bg-blue-100! sm:px-4!" loading={busy === 'save'} disabled={!dirty} onClick={() => perform('save')}>
                      {busy !== 'save' && <Save className="size-4" />}Save draft
                    </Button>
                    <Button type="submit" className="h-11! flex-auto rounded-xl! bg-teal-700! px-2! font-semibold! text-white shadow-sm hover:bg-teal-800! sm:px-4!">
                      <Send className="size-4" />Submit for verification
                    </Button>
                  </div>
                </div>
              </fieldset>
            </form>
          )}
        </div>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Send this report to the resident?" description="This deducts building parts from stock and locks the report for verification.">
        <div className="space-y-1 text-sm">
          {draft && <p>Time spent · {duration((Number(draft.labourHours) * 60 + Number(draft.labourMinutes)) * 60000)}</p>}
          {draft?.buildingParts.map((row) => <p key={row.part}>{data.inventory.find((item) => item._id === row.part)?.name} × {row.quantity}</p>)}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" disabled={Boolean(busy)} onClick={() => setConfirm(false)}>Keep editing</Button>
          <Button loading={busy === 'submit'} onClick={() => perform('submit')}>Send report</Button>
        </div>
      </Modal>
    </div>
  );
}
