import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';

import { getBuildings } from '../../api/buildings';
import { getPeople } from '../../api/users';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import Tabs from '../../components/Tabs';
import AccountModal from './AccountModal';
import PeopleTable from './PeopleTable';

const TABS = [
  { value: 'manager', label: 'Managers' },
  { value: 'owner', label: 'Owners' },
  { value: 'resident', label: 'Residents' },
];

// admin: every manager, owner and resident account; only managers are created here
export default function AdminPeople() {
  const [people, setPeople] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [role, setRole] = useState('manager');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  async function load() {
    try {
      const [peopleRes, buildingsRes] = await Promise.all([getPeople(), getBuildings()]);
      setPeople(peopleRes.data);
      setBuildings(buildingsRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load the people" text={error} />;

  const shown = people.filter((person) => person.role === role);
  const freeBuildings = buildings.filter((building) => !building.manager);

  return (
    <div>
      <PageHeader
        title="People"
        subtitle="Managers are added here. Residents and owners are added by the manager of their building."
        action={
          <Button onClick={() => setAdding(true)}>
            <Plus className="size-4" /> Add manager
          </Button>
        }
      />
      <Tabs tabs={TABS} value={role} onChange={setRole} />
      {shown.length === 0 ? <EmptyState title="Nobody here yet" /> : <PeopleTable people={shown} onChanged={load} canSetCommittee />}

      {adding && (
        <AccountModal
          role="manager"
          link={{ name: 'building', label: 'Building without a manager', options: freeBuildings.map((building) => ({ value: building._id, label: building.name })) }}
          onClose={() => setAdding(false)}
          onCreated={() => {
            setAdding(false);
            load();
          }}
        />
      )}
    </div>
  );
}
