import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';

import { createNotice, deleteNotice, getNotices } from '../../api/community';
import { formatDate } from '../../lib/format';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import Textarea from '../../components/Textarea';
import FormModal from './FormModal';
import { dhakaTime, fromDhaka } from './communityBits';

// the Notices tab of the posts board: the manager's news and the ongoing common-area issues
export default function Notices({ building, manager }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  function load() {
    getNotices(building)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, [building]);

  async function handleDelete(notice) {
    if (!window.confirm(`Remove the notice "${notice.title}"?`)) return;
    try {
      const res = await deleteNotice(building, notice._id);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
    load();
  }

  if (error) return <EmptyState title="Could not load the notices" text={error} />;
  if (!data) return <Loader />;

  return (
    <div className="space-y-4">
      {manager && <Button size="sm" onClick={() => setAdding(true)}><Plus className="size-4" /> New notice</Button>}

      {data.issues.length > 0 && (
        <Card title="Being fixed now" subtitle="Common-area problems. This list updates by itself.">
          <ul className="divide-y divide-line">
            {data.issues.map((issue) => (
              <li key={issue._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{issue.title}</p>
                  <p className="text-sm text-ink-3">{issue.area}{issue.floor ? `, floor ${issue.floor}` : ''}</p>
                </div>
                <StatusBadge status={issue.status} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {data.notices.length === 0 && <EmptyState title="No notices" text="News from the building manager appears here." />}
      {data.notices.map((notice) => (
        <Card key={notice._id} title={notice.title} subtitle={`${notice.createdBy.name} · ${formatDate(notice.createdAt)}${notice.until ? ` · until ${dhakaTime(notice.until)}` : ''}`}>
          <p className="whitespace-pre-wrap break-words text-ink-2">{notice.body}</p>
          {manager && <Button variant="secondary" size="sm" className="mt-4" onClick={() => handleDelete(notice)}>Remove</Button>}
        </Card>
      ))}

      {adding && (
        <FormModal
          title="New notice"
          description="Every resident gets a notification. It is also posted to the building's Telegram channel, which is public."
          start={{ title: '', body: '', until: '' }}
          submitLabel="Post notice"
          send={(form) => createNotice(building, { ...form, until: fromDhaka(form.until) })}
          onSaved={() => { setAdding(false); load(); }}
          onClose={() => setAdding(false)}
        >
          {(form, handleChange, errors) => (
            <>
              <Input label="Title *" name="title" maxLength={120} placeholder="e.g. Water off Friday" value={form.title} onChange={handleChange} error={errors.title} />
              <Textarea label="Notice *" name="body" rows={4} maxLength={1000} value={form.body} onChange={handleChange} error={errors.body} />
              <Input label="Hide after (optional, Dhaka time)" name="until" type="datetime-local" value={form.until} onChange={handleChange} error={errors.until} />
            </>
          )}
        </FormModal>
      )}
    </div>
  );
}
