import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowDown, MessageCircle, Plus, ChartNoAxesColumn, RefreshCw, X, Clock, CheckCircle2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import client from '../api/client';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import Notices from './community/Notices';

const path = '/maintenance-posts';
const card = 'min-w-0 rounded-xl border border-line bg-surface p-4 sm:p-5';
const date = value => new Date(value).toLocaleString('en-GB', {
  timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
const money = amount => '৳' + amount.toLocaleString('en-IN');
const tabs = ['Posts', 'Notices', 'Open polls', 'Past polls'];
const tabOf = post => !post.poll ? 'Posts' : post.poll.closed ? 'Past polls' : 'Open polls';

function Composer({ poll, save, close, busy }) {
  const [options, setOptions] = useState([0, 1]);
  const next = useRef(2);

  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!poll) {
      if (form.getAll('photos').length > 5) return toast.error('Choose up to five photos.');
      return save('', form);
    }
    const deadline = new Date(form.get('deadline') + '+06:00');
    if (isNaN(deadline)) return toast.error('Enter a valid deadline.');
    save('/polls', {
      title: form.get('title'), text: form.get('text').trim(), deadline: deadline.toISOString(),
      options: options.map(id => ({ label: form.get('label' + id), cost: Number(form.get('cost' + id)) })),
    });
  }

  return (
    <form onSubmit={submit} className={card + ' space-y-4'}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{poll ? 'New official poll' : 'Share a maintenance idea'}</h2>
        <Button type="button" size="icon" variant="ghost" aria-label="Close editor" onClick={close}><X className="size-4" /></Button>
      </div>
      <Input label={poll ? 'Poll question' : 'Post title'} name="title" required maxLength={120} />
      <Textarea label={poll ? 'Background (optional)' : 'Description'} name="text" rows={3} required={!poll} maxLength={2000} />
      {poll ? (
        <>
          <div className="space-y-3">
            {options.map((id, i) => (
              <div key={id} className="flex items-end gap-2">
                <Input name={'label' + id} label={'Option ' + (i + 1)} required maxLength={100} className="min-w-0 flex-1" />
                <Input name={'cost' + id} label="Cost (৳)" type="number" min="0" step="1" required className="w-24 sm:w-40" />
                {options.length > 2 && <Button type="button" variant="ghost" size="icon" aria-label={'Remove option ' + (i + 1)}
                  onClick={() => setOptions(options.filter(key => key !== id))}><X className="size-4" /></Button>}
              </div>
            ))}
            <Button type="button" variant="link" size="sm" onClick={() => setOptions([...options, next.current++])}>
              <Plus className="size-4" /> Add option
            </Button>
          </div>
          <Input label="Voting deadline (Dhaka time)" type="datetime-local" name="deadline" required />
          <p className="text-xs text-ink-3">Enter the estimated cost in whole taka. Use 0 for a no-cost option.</p>
        </>
      ) : (
        <label className="block text-sm font-medium">Photos (optional)
          <input type="file" name="photos" multiple accept="image/jpeg,image/png,image/webp"
            className="mt-2 block w-full text-xs file:mr-3 file:rounded-md file:bg-primary-soft file:px-3 file:py-2 file:text-primary" />
          <span className="mt-1 block text-xs font-normal text-ink-3">Up to 5 photos, 5 MB each</span>
        </label>
      )}
      <Button loading={busy}>{poll ? 'Publish poll' : 'Publish post'}</Button>
    </form>
  );
}

function Discussion({ post, send, busy }) {
  const [open, setOpen] = useState(false);
  async function comment(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await send('/comments', { text: form.elements.comment.value })) form.reset();
  }

  return (
    <div className="space-y-3 border-t pt-3">
      <div className="flex items-center gap-3">
        {!post.poll && <div className="flex items-center rounded-full bg-page">
          {[1, -1].map(value => {
            const Icon = value === 1 ? ArrowUp : ArrowDown;
            const selected = post.myReaction === value;
            return <div className="flex items-center" key={value}>
              {value === -1 && <span className="min-w-6 text-center text-sm font-semibold" aria-label="Post score">{post.score}</span>}
              <button disabled={busy} aria-label={value === 1 ? 'Upvote' : 'Downvote'} aria-pressed={selected}
                onClick={() => send('/reaction', { value: selected ? 0 : value }, 'put')}
                className={'rounded-full p-2 hover:bg-slate-200 ' + (selected ? 'bg-primary text-white hover:bg-primary-dark' : 'text-ink-2')}>
                <Icon className="size-4" />
              </button>
            </div>;
          })}
        </div>}
        <button className="flex items-center gap-2 py-1.5 text-sm font-medium text-ink-2 hover:text-primary"
          aria-expanded={open} onClick={() => setOpen(!open)}>
          <MessageCircle className="size-4" /> Comments ({post.comments.length})
        </button>
      </div>
      {open && <>
        {post.comments.map(c => <div key={c._id} className="rounded-lg bg-page p-3 text-sm">
          <p className="text-xs text-ink-3"><strong>{c.author?.name || 'Former member'}</strong> · {date(c.at)}</p>
          <p className="mt-1 whitespace-pre-wrap">{c.text}</p>
        </div>)}
        <form onSubmit={comment} className="flex gap-2">
          <Input className="min-w-0 flex-1" name="comment" required maxLength={800} aria-label="Comment" placeholder="Write a comment" />
          <Button disabled={busy}>Reply</Button>
        </form>
      </>}
    </div>
  );
}

function Decision({ poll, manager, send, busy }) {
  const { winner, options, total, history } = poll;
  if (winner === null) return <p className="rounded-lg bg-page p-3 text-sm">{total ? 'Tied result. No option was selected.' : 'Voting closed without any votes.'}</p>;
  const latest = history.at(-1)?.status;
  const choices = latest ? ['In progress', 'Completed'] : ['Approved', 'Declined'];
  async function update(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await send('/progress', Object.fromEntries(new FormData(form)))) form.reset();
  }

  return (
    <section className="space-y-3 rounded-xl bg-page p-4 text-sm">
      <h3 className="font-semibold">Most votes · {options[winner].label} · {money(options[winner].cost)}</h3>
      {!latest && <p className="text-ink-3">Waiting for the manager’s decision</p>}
      {latest && <ol className="space-y-3 border-l-2 border-blue-200 pl-4">
        {history.map((entry, i) => <li key={i}>
          <p className="font-semibold">{entry.status}</p>
          <p className="whitespace-pre-wrap">{entry.note}</p>
          <p className="mt-1 text-xs text-ink-3">{entry.author?.name} · {date(entry.at)}</p>
        </li>)}
      </ol>}
      {manager && !['Completed', 'Declined'].includes(latest) && (
        <form className="space-y-3" onSubmit={update}>
          <Select label={latest ? 'Implementation status' : 'Decision'} name="status" required placeholder="Choose status"
            options={choices.map(value => ({ value, label: value }))} />
          <Textarea label="Update for residents" name="note" rows={2} maxLength={600} required />
          <Button disabled={busy}>{latest ? 'Save progress' : 'Save decision'}</Button>
        </form>
      )}
    </section>
  );
}

function Poll({ poll, manager, send, busy }) {
  const [selected, setSelected] = useState(null);
  const canVote = !manager && !poll.closed && poll.myVote === null;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-3">
        <span className="flex items-center gap-1"><Clock className="size-4" />{poll.closed ? 'Closed' : 'Closes'} {date(poll.deadline)} · Dhaka</span>
        <span>{poll.total} {poll.total === 1 ? 'vote' : 'votes'}</span>
      </div>
      {poll.options.map((option, i) => {
        const percent = poll.total ? Math.round(option.count * 100 / poll.total) : 0;
        const mine = poll.myVote === i;
        return (
          <label key={i} className={'block rounded-xl border p-3 text-sm ' + (canVote ? 'cursor-pointer hover:border-primary ' : '') +
            ((canVote && selected === i) || mine ? 'border-primary bg-primary-soft' : '')}>
            <span className="flex flex-wrap items-center gap-2">
              {canVote && <input type="radio" name="option" checked={selected === i} onChange={() => setSelected(i)} />}
              <span className="font-semibold">{option.label}</span>
              {mine && <span className="flex items-center gap-1 text-xs text-primary"><CheckCircle2 className="size-4" />Your vote</span>}
              <span className="ml-auto font-medium">{money(option.cost)}</span>
            </span>
            <span className="mt-2 flex items-center gap-3">
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                <span className="block h-full rounded-full bg-primary" style={{ width: percent + '%' }} />
              </span>
              <span className="text-xs tabular-nums text-ink-2">{option.count} · {percent}%</span>
            </span>
          </label>
        );
      })}
      {canVote && <div className="flex flex-wrap items-center gap-3">
        <Button disabled={busy || selected === null} onClick={() => send('/vote', { option: selected })}>Submit vote</Button>
        <p className="text-xs text-ink-3">One vote per person. Your choice is final.</p>
      </div>}
      {manager && !poll.closed && <p className="text-xs text-ink-3">Only residents and flat owners can vote.</p>}
      {poll.closed && <Decision poll={poll} manager={manager} send={send} busy={busy} />}
    </div>
  );
}

export default function MaintenancePost() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  // the home page links to the notices of a building
  const [params] = useSearchParams();
  const [building, setBuilding] = useState(params.get('building') || '');
  const [tab, setTab] = useState(params.get('tab') || 'Posts');
  const [editor, setEditor] = useState('');
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);

  const load = useCallback(async () => {
    const id = ++sequence.current;
    try {
      const response = await client.get(path, { params: { building: building || undefined } });
      if (id === sequence.current) {
        setData(response.data);
        setError('');
      }
    } catch (err) {
      if (id === sequence.current) setError(err.message);
    }
  }, [building]);

  useEffect(() => {
    load();
    window.addEventListener('focus', load);
    return () => {
      sequence.current++;
      window.removeEventListener('focus', load);
    };
  }, [load]);

  // Refresh the results when the next poll expires, even if the page stays open.
  useEffect(() => {
    if (!data) return;
    const open = data.items.filter(p => p.poll && !p.poll.closed);
    if (!open.length) return;
    const next = Math.min(...open.map(p => Date.parse(p.poll.deadline)));
    const timer = setTimeout(load, Math.max(1000, Math.min(30000, next - Date.now() + 250)));
    return () => clearTimeout(timer);
  }, [data, load]);

  async function send(suffix, body, method = 'post') {
    setBusy(true);
    try {
      await client({ method, url: path + suffix, data: body, params: { building: data.building } });
      if (!suffix || suffix === '/polls') {
        setEditor('');
        setTab(suffix ? 'Open polls' : 'Posts');
      }
      await load();
      return true;
    } catch (err) {
      toast.error(err.message);
      await load();
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (error) return <EmptyState title="Cannot load maintenance posts" text={error} action={<Button onClick={load}>Retry</Button>} />;
  if (!data) return <Loader />;
  const { items, buildings, manager, canPoll } = data;
  const visible = items.filter(item => tabOf(item) === tab);
  const name = buildings.find(b => b._id === data.building)?.name;

  return (
    <div className="mx-auto max-w-3xl space-y-5 wrap-anywhere">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Maintenance posts</h1>
          {buildings.length === 1 ? <p className="mt-1 text-sm text-ink-3">{name}</p> :
            <Select name="building" className="mt-2" aria-label="Building" value={data.building} disabled={busy || Boolean(editor)}
              options={buildings.map(b => ({ value: b._id, label: b.name }))}
              onChange={e => { setData(null); setBuilding(e.target.value); }} />}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="icon" variant="secondary" aria-label="Refresh board" onClick={load} disabled={busy}><RefreshCw className="size-4" /></Button>
          {canPoll && <Button variant="secondary" disabled={busy} onClick={() => setEditor('poll')}>
            <ChartNoAxesColumn className="size-4" /> New poll
          </Button>}
          <Button disabled={busy} onClick={() => setEditor('post')}><Plus className="size-4" /> New post</Button>
        </div>
      </div>
      {editor && <Composer key={editor} poll={editor === 'poll'} save={send} close={() => setEditor('')} busy={busy} />}
      <div className="flex rounded-xl border bg-surface p-1">
        {tabs.map(label => <button key={label} aria-pressed={tab === label} onClick={() => setTab(label)}
          className="flex-1 rounded-lg px-1 py-2 text-xs font-semibold text-ink-2 aria-pressed:bg-primary-soft aria-pressed:text-primary sm:text-sm">
          {label}{label !== 'Notices' && ` (${items.filter(item => tabOf(item) === label).length})`}
        </button>)}
      </div>
      {tab === 'Notices' && <Notices building={data.building} manager={manager} />}
      {tab !== 'Notices' && !visible.length && <EmptyState title={'No ' + tab.toLowerCase() + ' yet'}
        text={tab === 'Posts' ? 'Share an improvement idea or discuss a maintenance issue.' :
          tab === 'Open polls' ? 'Active building decisions will appear here.' : 'Closed polls, results and implementation updates will appear here.'} />}
      {visible.map(post => {
        const actions = { busy, send: (suffix, body, method) => send('/' + post._id + suffix, body, method) };
        const author = post.author;
        return (
          <article className={card + ' space-y-4'} key={post._id}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-3">
              <span className="capitalize"><strong className="text-sm text-ink-2">{author?.name || 'Former member'}</strong> · {author?.committee || author?.role}</span>
              <span>{date(post.createdAt)}</span>
            </div>
            <div>
              {post.poll && <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">Official poll · Estimated costs</p>}
              <h2 className="text-lg font-semibold">{post.title}</h2>
              {post.text && <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-ink-2">{post.text}</p>}
            </div>
            {post.photos.length > 0 && <div className="grid grid-cols-2 gap-2">
              {post.photos.map(photo => <a key={photo.publicId} href={photo.url} target="_blank" rel="noreferrer" className="only:col-span-2">
                <img className="max-h-96 w-full rounded-lg bg-page object-contain" loading="lazy" src={photo.url} alt={post.title} />
              </a>)}
            </div>}
            {post.poll && <Poll poll={post.poll} manager={manager} {...actions} />}
            <Discussion post={post} {...actions} />
          </article>
        );
      })}
    </div>
  );
}
