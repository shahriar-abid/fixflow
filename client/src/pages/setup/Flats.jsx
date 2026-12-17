import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { createFlat, getFlats, setOccupant, setOwner, updateFlat } from '../../api/buildings';
import { getPeople } from '../../api/users';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import PageHeader from '../../components/PageHeader';
import Select from '../../components/Select';
import Tabs from '../../components/Tabs';
import AccountModal from './AccountModal';
import ChecksModal from './ChecksModal';
import PeopleTable from './PeopleTable';

const TABS = [
  { value: 'flats', label: 'Flats' },
  { value: 'people', label: 'Residents and owners' },
];

// manager: the flats of the building, who lives in them and who owns them
export default function Flats() {
  const { user } = useAuth();
  const buildingId = user.building ? user.building._id : null;

  const [tab, setTab] = useState('flats');
  const [flats, setFlats] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // the open window: { type: 'flat' | 'occupant' | 'owner' | 'checks', flat } or { type: 'resident' | 'newOwner' }
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState({ no: '', floor: '', user: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const [flatsRes, peopleRes] = await Promise.all([getFlats(buildingId), getPeople()]);
      setFlats(flatsRes.data);
      setPeople(peopleRes.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (buildingId) load();
    else setLoading(false);
  }, [buildingId]);

  if (loading) return <Loader />;
  if (!buildingId) return <EmptyState title="No building yet" text="The admin has not linked your account to a building." />;
  if (error) return <EmptyState title="Could not load the flats" text={error} />;

  const companyOwned = (flat) => flat.owner.role === 'admin';
  const toOptions = (list) => list.map((flat) => ({ value: flat._id, label: `Flat ${flat.no}` }));
  const active = people.filter((person) => person.isActive);
  const withoutHome = active.filter((person) => person.role === 'resident' && !person.livesIn);

  function openWindow(type, flat = null) {
    let floor = '';
    if (flat && flat.floor !== undefined) floor = flat.floor;
    setForm({ no: flat ? flat.no : '', floor, user: type === 'owner' && !companyOwned(flat) ? flat.owner._id : '' });
    setErrors({});
    setOpen({ type, flat });
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function save(send) {
    setErrors({});
    setSaving(true);
    try {
      const res = await send();
      toast.success(res.message);
      setOpen(null);
      load();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const { type, flat } = open;
    if (type === 'occupant' && !form.user) {
      setErrors({ user: 'Select a resident' });
      return;
    }
    save(() => {
      const body = { no: form.no, floor: form.floor };
      if (type === 'occupant') return setOccupant(buildingId, flat._id, form.user);
      if (type === 'owner') return setOwner(buildingId, flat._id, form.user || null);
      return flat ? updateFlat(buildingId, flat._id, body) : createFlat(buildingId, body);
    });
  }

  function handleMoveOut(flat) {
    if (window.confirm(`${flat.occupant.name} moves out of flat ${flat.no}?`)) {
      save(() => setOccupant(buildingId, flat._id, null));
    }
  }

  return (
    <div>
      <PageHeader
        title="Flats and people"
        subtitle={`${user.building.name}: who lives in each flat and who owns it.`}
        action={
          tab === 'flats' ? (
            <Button onClick={() => openWindow('flat')}>
              <Plus className="size-4" /> Add flat
            </Button>
          ) : (
            <>
              <Button onClick={() => setOpen({ type: 'resident' })}>
                <Plus className="size-4" /> Add resident
              </Button>
              <Button variant="secondary" onClick={() => setOpen({ type: 'newOwner' })}>
                <Plus className="size-4" /> Add owner
              </Button>
            </>
          )
        }
      />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === 'people' && people.length === 0 && <EmptyState title="Nobody here yet" text="Add a resident or an owner." />}
      {tab === 'people' && people.length > 0 && <PeopleTable people={people} onChanged={load} />}

      {tab === 'flats' && flats.length === 0 && <EmptyState title="No flats yet" text="Add the flats of this building." />}
      {tab === 'flats' && flats.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
          {flats.map((flat) => (
            <li key={flat._id} className="flex flex-col gap-3 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <p className="font-semibold">
                  Flat {flat.no} {flat.floor !== undefined && <span className="text-sm font-normal text-ink-3">floor {flat.floor}</span>}
                </p>
                <p className="text-sm text-ink-3">
                  {flat.occupant ? `${flat.occupant.name} lives here` : 'Vacant'} · Owner: {flat.owner.name}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {flat.occupant ? (
                  <Button variant="secondary" size="sm" onClick={() => handleMoveOut(flat)}>Move out</Button>
                ) : (
                  <Button size="sm" onClick={() => openWindow('occupant', flat)}>Move in</Button>
                )}
                <Button variant="secondary" size="sm" onClick={() => openWindow('owner', flat)}>Change owner</Button>
                <Button variant="secondary" size="sm" onClick={() => setOpen({ type: 'checks', flat })}>Move-in check</Button>
                <Button variant="ghost" size="sm" onClick={() => openWindow('flat', flat)}>Edit</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {open && ['flat', 'occupant', 'owner'].includes(open.type) && (
        <Modal
          open
          onClose={() => setOpen(null)}
          title={open.type === 'flat' ? (open.flat ? `Edit flat ${open.flat.no}` : 'Add flat') : `${open.type === 'owner' ? 'Owner of' : 'Move into'} flat ${open.flat.no}`}
          description={open.type === 'occupant' ? 'Only residents who do not live in a flat are listed. For a new person, use Add resident.' : ''}
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {open.type === 'flat' && (
              <>
                <Input label="Flat number *" name="no" placeholder="e.g. 5B" value={form.no} onChange={handleChange} error={errors.no} />
                <Input label="Floor *" name="floor" type="number" min="0" value={form.floor} onChange={handleChange} error={errors.floor} />
              </>
            )}
            {open.type === 'occupant' && (
              <Select label="Resident" name="user" placeholder="Select a resident" value={form.user} onChange={handleChange} error={errors.user} options={withoutHome.map((person) => ({ value: person._id, label: person.name }))} />
            )}
            {open.type === 'owner' && (
              <Select label="Owner" name="user" placeholder="The company" value={form.user} onChange={handleChange} error={errors.user} options={active.map((person) => ({ value: person._id, label: `${person.name} (${person.role})` }))} />
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setOpen(null)}>Cancel</Button>
              <Button type="submit" loading={saving}>Save</Button>
            </div>
          </form>
        </Modal>
      )}

      {open && open.type === 'checks' && <ChecksModal flat={open.flat} canAnswer onClose={() => setOpen(null)} />}

      {open && ['resident', 'newOwner'].includes(open.type) && (
        <AccountModal
          role={open.type === 'resident' ? 'resident' : 'owner'}
          link={
            open.type === 'resident'
              ? { name: 'flat', label: 'Vacant flat', options: toOptions(flats.filter((flat) => !flat.occupant)) }
              : { name: 'flat', label: 'Company-owned flat', options: toOptions(flats.filter(companyOwned)) }
          }
          onClose={() => setOpen(null)}
          onCreated={() => {
            setOpen(null);
            load();
          }}
        />
      )}
    </div>
  );
}
