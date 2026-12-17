import { useState } from 'react';
import toast from 'react-hot-toast';

import { setActive, setCommittee } from '../../api/users';
import Button from '../../components/Button';
import Input from '../../components/Input';
import FormModal from '../community/FormModal';

// "Lives in 5B · Owns 3A, 7A", or the building a manager runs
function linkText(person) {
  if (person.role === 'manager') return person.building ? `Runs ${person.building.name}` : 'No building';

  const parts = [];
  if (person.livesIn) parts.push(`Lives in ${person.livesIn.no}`);
  if (person.owns.length > 0) parts.push(`Owns ${person.owns.map((flat) => flat.no).join(', ')}`);
  return parts.join(' · ') || 'No flat';
}

// accounts with a button to switch each one off or on
// canSetCommittee: the admin also gets a button for the committee badge
export default function PeopleTable({ people, onChanged, canSetCommittee = false }) {
  const [savingId, setSavingId] = useState('');
  const [badgeFor, setBadgeFor] = useState(null); // the person getting a committee title

  async function toggle(person) {
    if (person.isActive && !window.confirm(`Deactivate ${person.name}? They will not be able to log in.`)) return;
    setSavingId(person._id);
    try {
      const res = await setActive(person._id, !person.isActive);
      toast.success(res.message);
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingId('');
    }
  }

  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
        {people.map((person) => (
          <li key={person._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {person.name}
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize text-ink-2">{person.role}</span>
                {person.committee && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-ink-2">Committee {person.committee}</span>}
                {!person.isActive && <span className="rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-medium text-danger">Deactivated</span>}
              </p>
              <p className="mt-0.5 break-words text-sm text-ink-3">{linkText(person)} · {person.email}{person.phone ? ` · ${person.phone}` : ''}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {canSetCommittee && person.role !== 'manager' && person.owns.length > 0 && (
                <Button variant="secondary" size="sm" onClick={() => setBadgeFor(person)}>Committee</Button>
              )}
              <Button variant="secondary" size="sm" loading={savingId === person._id} onClick={() => toggle(person)}>
                {person.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {badgeFor && (
        <FormModal
          title={`Committee: ${badgeFor.name}`}
          description="Committee members write the decisions at meetings and can see the building fund."
          start={{ title: badgeFor.committee || '' }}
          submitLabel="Save"
          send={(form) => setCommittee(badgeFor._id, form.title)}
          onSaved={() => { setBadgeFor(null); onChanged(); }}
          onClose={() => setBadgeFor(null)}
        >
          {(form, handleChange, errors) => (
            <Input label="Title (leave empty to remove)" name="title" maxLength={40} placeholder="e.g. Secretary" value={form.title} onChange={handleChange} error={errors.title} />
          )}
        </FormModal>
      )}
    </>
  );
}
