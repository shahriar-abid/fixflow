import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { closeMeeting, getMeetings, saveDecision, saveMeeting, suggestTopic } from '../../api/community';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Textarea from '../../components/Textarea';
import FormModal from './FormModal';
import TopicItem from './TopicItem';
import { dhakaTime, fromDhaka, toDhaka } from './communityBits';

const EMPTY_ACTION = { what: '', who: '', by: '' };

// the next meeting with its agenda, the possible topics, and past meetings
export default function Meetings({ board }) {
  const { building, isManager, isCommittee } = board;
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  // the open window: { type: 'topic' | 'plan' | 'close' } or { type: 'decide', topic }
  const [open, setOpen] = useState(null);

  function load() {
    getMeetings(building)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, []);

  if (error) return <EmptyState title="Could not load the meetings" text={error} />;
  if (!data) return <Loader />;

  const { next, started, past, topics } = data;
  const close = () => setOpen(null);
  const saved = () => { setOpen(null); load(); };
  // a decided topic stays on the agenda, so it is not offered again
  const choices = next ? [...next.topics.filter((topic) => !topic.decision), ...topics] : topics;

  return (
    <div className="space-y-4">
      <Card title="Next meeting" subtitle={next ? `${dhakaTime(next.at)} · ${next.place}` : 'No meeting is planned yet.'}>
        {next && next.topics.length === 0 && <p className="text-sm text-ink-3">The agenda is empty.</p>}
        {next && (
          <ul className="divide-y divide-line">
            {next.topics.map((topic) => (
              <TopicItem key={topic._id} topic={topic}>
                {isCommittee && started && (
                  <Button size="sm" onClick={() => setOpen({ type: 'decide', topic })}>{topic.decision ? 'Change decision' : 'Write decision'}</Button>
                )}
              </TopicItem>
            ))}
          </ul>
        )}
        {isManager && (
          <div className={`flex flex-wrap gap-2 ${next ? 'mt-6' : ''}`}>
            <Button size="sm" variant={next ? 'secondary' : 'primary'} onClick={() => setOpen({ type: 'plan' })}>{next ? 'Change meeting' : 'Plan a meeting'}</Button>
            {next && started && <Button size="sm" onClick={() => setOpen({ type: 'close' })}>Close meeting</Button>}
          </div>
        )}
        {next && isCommittee && !started && <p className="mt-4 text-sm text-ink-3">You can write decisions from the day of the meeting.</p>}
      </Card>

      <Card title="Possible topics" subtitle="Anyone can suggest one. The manager picks the agenda from this list.">
        {topics.length === 0 && <p className="text-sm text-ink-3">No topics are waiting.</p>}
        <ul className="divide-y divide-line">
          {topics.map((topic) => <TopicItem key={topic._id} topic={topic} />)}
        </ul>
        <Button size="sm" variant="secondary" className="mt-6" onClick={() => setOpen({ type: 'topic' })}><Plus className="size-4" /> Suggest a topic</Button>
      </Card>

      {past.map((meeting) => (
        <Card key={meeting._id} title={`Meeting of ${dhakaTime(meeting.at)}`} subtitle={meeting.place}>
          <p className="whitespace-pre-wrap break-words text-ink-2">{meeting.notes}</p>
          {meeting.topics.length > 0 && (
            <ul className="mt-5 divide-y divide-line border-t border-line pt-5">
              {meeting.topics.map((topic) => <TopicItem key={topic._id} topic={topic} />)}
            </ul>
          )}
        </Card>
      ))}

      {open && open.type === 'topic' && (
        <FormModal title="Suggest a topic" start={{ title: '', details: '' }} submitLabel="Suggest" send={(form) => suggestTopic(building, form)} onSaved={saved} onClose={close}>
          {(form, handleChange, errors) => (
            <>
              <Input label="Topic *" name="title" maxLength={120} placeholder="e.g. Parking for visitors" value={form.title} onChange={handleChange} error={errors.title} />
              <Textarea label="Details" name="details" rows={4} maxLength={1000} value={form.details} onChange={handleChange} error={errors.details} />
            </>
          )}
        </FormModal>
      )}

      {open && open.type === 'plan' && (
        <FormModal
          title={next ? 'Change meeting' : 'Plan a meeting'}
          description="Everyone in the building gets a notification when you save."
          start={{ at: next ? toDhaka(next.at) : '', place: next ? next.place : '', topics: next ? next.topics.map((topic) => topic._id) : [] }}
          submitLabel="Save and notify"
          send={(form) => saveMeeting(building, { ...form, at: fromDhaka(form.at) })}
          onSaved={saved}
          onClose={close}
        >
          {(form, handleChange, errors, setForm) => (
            <>
              <Input label="Date and time (Dhaka) *" name="at" type="datetime-local" value={form.at} onChange={handleChange} error={errors.at} />
              <Input label="Place *" name="place" maxLength={120} placeholder="e.g. Ground floor lobby" value={form.place} onChange={handleChange} error={errors.place} />
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Agenda</legend>
                {choices.length === 0 && <p className="text-sm text-ink-3">There are no topics to pick from yet.</p>}
                {choices.map((topic) => (
                  <label key={topic._id} className="flex items-start gap-2 py-1.5">
                    <input
                      type="checkbox"
                      className="mt-1.5"
                      checked={form.topics.includes(topic._id)}
                      onChange={(e) => setForm({ ...form, topics: e.target.checked ? [...form.topics, topic._id] : form.topics.filter((id) => id !== topic._id) })}
                    />
                    <span className="min-w-0 break-words">{topic.title}</span>
                  </label>
                ))}
              </fieldset>
            </>
          )}
        </FormModal>
      )}

      {open && open.type === 'decide' && (
        <FormModal
          title="Write decision"
          description={open.topic.title}
          start={{
            decision: open.topic.decision || '',
            actions: open.topic.actions.map(({ what, who, by }) => ({ what, who, by: by.slice(0, 10) })),
          }}
          submitLabel="Save decision"
          send={(form) => saveDecision(building, open.topic._id, form)}
          onSaved={saved}
          onClose={close}
        >
          {(form, handleChange, errors, setForm) => {
            const changeAction = (index, field, value) => setForm({
              ...form, actions: form.actions.map((action, i) => (i === index ? { ...action, [field]: value } : action)),
            });
            return (
              <>
                <Textarea label="What was decided? *" name="decision" rows={3} maxLength={1000} value={form.decision} onChange={handleChange} error={errors.decision} />
                {form.actions.map((action, index) => (
                  <div key={index} className="space-y-3 rounded-xl bg-page p-4">
                    <Input id={`what-${index}`} label="What has to be done *" maxLength={200} value={action.what} onChange={(e) => changeAction(index, 'what', e.target.value)} error={errors[`actions[${index}].what`]} />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input id={`who-${index}`} label="Who *" maxLength={80} value={action.who} onChange={(e) => changeAction(index, 'who', e.target.value)} error={errors[`actions[${index}].who`]} />
                      <Input id={`by-${index}`} label="By when *" type="date" value={action.by} onChange={(e) => changeAction(index, 'by', e.target.value)} error={errors[`actions[${index}].by`]} />
                    </div>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setForm({ ...form, actions: form.actions.filter((_, i) => i !== index) })}><Trash2 className="size-4" /> Remove</Button>
                  </div>
                ))}
                {form.actions.length < 10 && (
                  <Button type="button" variant="secondary" size="sm" onClick={() => setForm({ ...form, actions: [...form.actions, EMPTY_ACTION] })}><Plus className="size-4" /> Add action item</Button>
                )}
              </>
            );
          }}
        </FormModal>
      )}

      {open && open.type === 'close' && (
        <FormModal
          title="Close meeting"
          description="Topics without a decision go back to the possible topics. Decisions cannot be changed after this."
          start={{ notes: '' }}
          submitLabel="Close meeting"
          send={(form) => closeMeeting(building, next._id, form.notes)}
          onSaved={saved}
          onClose={close}
        >
          {(form, handleChange, errors) => (
            <Textarea label="Meeting notes *" name="notes" rows={5} maxLength={2000} value={form.notes} onChange={handleChange} error={errors.notes} />
          )}
        </FormModal>
      )}
    </div>
  );
}
