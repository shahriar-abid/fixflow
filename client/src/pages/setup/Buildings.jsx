import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';

import { createBuilding, getBuildings, setManager, updateBuilding } from '../../api/buildings';
import { getPeople } from '../../api/users';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Detail from '../../components/Detail';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import PageHeader from '../../components/PageHeader';
import Select from '../../components/Select';
import { taka } from '../quotes/quoteBits';

const EMPTY_FORM = { name: '', area: '', address: '', serviceCharge: '', telegramChannel: '' };

// admin: the company's buildings and who manages each one
export default function Buildings() {
  const [buildings, setBuildings] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(null); // 'new' or the building being edited
  const [form, setForm] = useState(EMPTY_FORM);
  const [assigning, setAssigning] = useState(null); // the building getting a manager
  const [managerId, setManagerId] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const [buildingsRes, peopleRes] = await Promise.all([getBuildings(), getPeople()]);
      setBuildings(buildingsRes.data);
      setManagers(peopleRes.data.filter((person) => person.role === 'manager' && person.isActive));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openForm(building) {
    setEditing(building || 'new');
    setErrors({});
    if (!building) {
      setForm(EMPTY_FORM);
      return;
    }
    setForm({
      name: building.name,
      area: building.area || '',
      address: building.address,
      serviceCharge: building.serviceCharge,
      telegramChannel: building.telegramChannel || '',
    });
  }

  function openAssign(building) {
    setAssigning(building);
    setManagerId(building.manager ? building.manager._id : '');
    setErrors({});
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  // runs the request, then closes the open window and loads the list again
  async function save(e, send) {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const res = await send();
      toast.success(res.message);
      setEditing(null);
      setAssigning(null);
      load();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  const addButton = (
    <Button onClick={() => openForm(null)}>
      <Plus className="size-4" /> Add building
    </Button>
  );

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load the buildings" text={error} />;

  return (
    <div>
      <PageHeader title="Buildings" subtitle="The company's buildings and the manager who runs each one." action={addButton} />

      {buildings.length === 0 && <EmptyState title="No buildings yet" text="Add the first building, then give it a manager." />}

      <div className="grid gap-4 md:grid-cols-2">
        {buildings.map((building) => (
          <div key={building._id} className="flex flex-col rounded-xl bg-surface p-6">
            <h2 className="text-lg font-semibold">{building.name}</h2>
            <p className="text-sm text-ink-3">{building.address}</p>
            <dl className="mt-5 grid grid-cols-2 gap-4">
              <Detail label="Manager">{building.manager ? building.manager.name : 'No manager'}</Detail>
              <Detail label="Service charge">{taka(building.serviceCharge)} a month</Detail>
            </dl>
            <div className="mt-auto flex flex-wrap gap-2 pt-6">
              <Button variant="secondary" size="sm" onClick={() => openForm(building)}>Edit</Button>
              <Button variant="secondary" size="sm" onClick={() => openAssign(building)}>
                {building.manager ? 'Change manager' : 'Assign manager'}
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add building' : 'Edit building'}>
        <form noValidate className="space-y-4" onSubmit={(e) => save(e, () => (editing === 'new' ? createBuilding(form) : updateBuilding(editing._id, form)))}>
          <Input label="Name *" name="name" value={form.name} onChange={handleChange} error={errors.name} />
          <Input label="Area" name="area" placeholder="e.g. Dhanmondi" value={form.area} onChange={handleChange} error={errors.area} />
          <Input label="Address *" name="address" value={form.address} onChange={handleChange} error={errors.address} />
          <Input label="Service charge per flat, a month (৳) *" name="serviceCharge" type="number" min="0" value={form.serviceCharge} onChange={handleChange} error={errors.serviceCharge} />
          <Input label="Telegram channel" name="telegramChannel" placeholder="@green_view" value={form.telegramChannel} onChange={handleChange} error={errors.telegramChannel} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>

      <Modal open={assigning !== null} onClose={() => setAssigning(null)} title="Choose the manager" description="A manager runs one building. Someone who runs another building leaves it.">
        <form noValidate className="space-y-4" onSubmit={(e) => save(e, () => setManager(assigning._id, managerId))}>
          <Select
            label="Manager"
            name="manager"
            placeholder="Select a manager"
            value={managerId}
            onChange={(e) => setManagerId(e.target.value)}
            options={managers.map((manager) => ({ value: manager._id, label: `${manager.name} (${manager.building ? manager.building.name : 'no building'})` }))}
            error={errors.manager}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setAssigning(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
