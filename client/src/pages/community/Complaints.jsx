import { useEffect, useState } from 'react';
import { MessageSquareWarning, Plus } from 'lucide-react';

import { createComplaint, getComplaints } from '../../api/community';
import { formatDate } from '../../lib/format';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import ListRow from '../../components/ListRow';
import Loader from '../../components/Loader';
import Textarea from '../../components/Textarea';
import FormModal from './FormModal';
import { ComplaintStatus } from './communityBits';

export default function Complaints({ board }) {
  const { building, isManager, isCommittee } = board;
  const [complaints, setComplaints] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  function load() {
    getComplaints(building)
      .then((res) => setComplaints(res.data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, []);

  if (error) return <EmptyState title="Could not load the complaints" text={error} />;
  if (!complaints) return <Loader />;

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-3">
          {isManager || isCommittee ? 'Every complaint in this building.' : 'Your complaints.'} Only the author, the manager and the committee can read a complaint.
        </p>
        {!isManager && <Button size="sm" className="shrink-0 self-start" onClick={() => setAdding(true)}><Plus className="size-4" /> New complaint</Button>}
      </div>

      {complaints.length === 0 && <EmptyState title="No complaints" text="Noise, parking, a guard or a building rule: anything that is not a repair." />}
      {complaints.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
          {complaints.map((complaint) => (
            <ListRow
              key={complaint._id}
              to={`/community/complaints/${complaint._id}?building=${building}`}
              icon={MessageSquareWarning}
              title={complaint.title}
              meta={`${complaint.by.name} · ${formatDate(complaint.createdAt)}`}
              right={<ComplaintStatus status={complaint.status} />}
            />
          ))}
        </ul>
      )}

      {adding && (
        <FormModal
          title="New complaint"
          description="The manager and the committee see your name. For something broken, use New Request instead."
          start={{ title: '', body: '' }}
          submitLabel="Send complaint"
          send={(form) => createComplaint(building, form)}
          onSaved={() => { setAdding(false); load(); }}
          onClose={() => setAdding(false)}
        >
          {(form, handleChange, errors) => (
            <>
              <Input label="Title *" name="title" maxLength={120} placeholder="e.g. Loud music at night" value={form.title} onChange={handleChange} error={errors.title} />
              <Textarea label="What happened? *" name="body" rows={5} maxLength={1000} value={form.body} onChange={handleChange} error={errors.body} />
            </>
          )}
        </FormModal>
      )}
    </div>
  );
}
