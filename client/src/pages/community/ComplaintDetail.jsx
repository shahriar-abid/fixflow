import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { getComplaint, makeTopic, replyToComplaint, resolveComplaint } from '../../api/community';
import { formatDateTime } from '../../lib/format';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import Textarea from '../../components/Textarea';
import { ComplaintStatus } from './communityBits';

// one complaint and the talk between its author and the manager
export default function ComplaintDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const building = params.get('building') || undefined;
  const { user } = useAuth();

  const [complaint, setComplaint] = useState(null);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [working, setWorking] = useState(false);

  function load() {
    return getComplaint(building, id)
      .then((res) => setComplaint(res.data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, [id]);

  // action is a function that calls the API; returns true when it worked
  async function run(action) {
    setWorking(true);
    let worked = false;
    try {
      const res = await action();
      toast.success(res.message);
      worked = true;
    } catch (err) {
      toast.error(err.message);
    }
    await load();
    setWorking(false);
    return worked;
  }

  async function handleReply(e) {
    e.preventDefault();
    if (await run(() => replyToComplaint(building, id, text))) setText('');
  }

  function handleTopic() {
    if (window.confirm(`Everyone in the building will see the title "${complaint.title}" as a topic, without the text or the author. Continue?`)) {
      run(() => makeTopic(building, id));
    }
  }

  if (error) return <EmptyState title="Could not open this complaint" text={error} />;
  if (!complaint) return <Loader />;

  const isManager = user.role === 'manager';
  // the committee can read, but not take part
  const canAct = complaint.status !== 'Resolved' && (isManager || complaint.by._id === user._id);
  const canMakeTopic = isManager && ['Open', 'Manager replied'].includes(complaint.status);

  return (
    <div className="max-w-3xl">
      <PageHeader
        back={{ to: `/community?tab=complaints${building ? `&building=${building}` : ''}`, label: 'Complaints' }}
        title={complaint.title}
        badge={<ComplaintStatus status={complaint.status} />}
        subtitle={`${complaint.by.name} · ${formatDateTime(complaint.createdAt)}`}
      />

      <div className="space-y-4">
        <Card>
          <p className="whitespace-pre-wrap break-words leading-relaxed text-ink-2">{complaint.body}</p>
          {canAct && (
            <div className="mt-6 flex flex-wrap gap-2">
              {canMakeTopic && <Button variant="secondary" size="sm" loading={working} onClick={handleTopic}>Discuss at a meeting</Button>}
              <Button variant="secondary" size="sm" loading={working} onClick={() => run(() => resolveComplaint(building, id))}>Mark resolved</Button>
            </div>
          )}
        </Card>

        <Card title="Replies">
          {complaint.thread.length === 0 && <p className="text-sm text-ink-3">No replies yet.</p>}
          <ul className="space-y-3">
            {complaint.thread.map((message) => (
              <li key={message._id} className="rounded-xl bg-page px-4 py-3">
                <p className="text-sm text-ink-3"><span className="font-semibold text-ink">{message.by.name}</span> · <span className="mono">{formatDateTime(message.at)}</span></p>
                <p className="mt-1 whitespace-pre-wrap break-words">{message.text}</p>
              </li>
            ))}
          </ul>
          {canAct && (
            <form onSubmit={handleReply} className="mt-5 space-y-3">
              <Textarea name="text" aria-label="Reply" rows={3} maxLength={500} placeholder="Write a reply" value={text} onChange={(e) => setText(e.target.value)} />
              <Button type="submit" size="sm" loading={working} disabled={!text.trim()}>Send reply</Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
