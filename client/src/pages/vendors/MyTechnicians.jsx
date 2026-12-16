import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';

import { getMyTechnicians } from '../../api/vendors';
import { createAccount } from '../../api/users';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import RatingLabel from './RatingLabel';

const EMPTY_FORM = { name: '', email: '', phone: '', password: '', skills: '' };

export default function MyTechnicians() {
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function load() {
    getMyTechnicians()
      .then((res) => setTechnicians(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    // "AC repair, Gas refill" -> ['AC repair', 'Gas refill']
    const skills = form.skills
      .split(',')
      .map((skill) => skill.trim())
      .filter((skill) => skill !== '');

    setErrors({});
    setSaving(true);
    try {
      const res = await createAccount({ ...form, skills, role: 'technician' });
      toast.success(res.message);
      setShowForm(false);
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">My technicians</h1>
          <p className="mt-1 text-sm text-ink-3">The people you send to inspect and repair.</p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="size-4" /> Add technician
        </Button>
      </div>

      {loading && <Loader />}
      {!loading && error && <EmptyState title="Could not load your technicians" text={error} />}
      {!loading && !error && technicians.length === 0 && <EmptyState title="No technicians yet" text="Add your first technician." />}

      {technicians.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {technicians.map((technician) => (
            <li key={technician._id} className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-semibold">{technician.name}</p>
                <p className="truncate text-xs text-ink-3">{technician.email}</p>
                <p className="mt-1 text-sm text-ink-2">{technician.skills.join(', ') || 'No skills listed'}</p>
              </div>
              <p className="shrink-0 text-sm">
                <RatingLabel rating={technician.rating} />
              </p>
            </li>
          ))}
        </ul>
      )}

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Add technician" description="The technician logs in with this email and starting password.">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input label="Name *" name="name" value={form.name} onChange={handleChange} error={errors.name} />
          <Input label="Email *" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
          <Input label="Phone" name="phone" type="tel" value={form.phone} onChange={handleChange} error={errors.phone} />
          <Input label="Starting password *" name="password" placeholder="At least 8 characters" value={form.password} onChange={handleChange} error={errors.password} />
          <Input label="Skills (separate with commas)" name="skills" placeholder="e.g. AC repair, Gas refill" value={form.skills} onChange={handleChange} error={errors.skills} />

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create technician account
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
