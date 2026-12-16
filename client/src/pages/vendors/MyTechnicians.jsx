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
import PageHeader from '../../components/PageHeader';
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
      <PageHeader
        title="My technicians"
        subtitle="The people you send to inspect and repair."
        action={
          <Button onClick={() => setShowForm(true)}>
            <Plus className="size-4" /> Add technician
          </Button>
        }
      />

      {loading && <Loader />}
      {!loading && error && <EmptyState title="Could not load your technicians" text={error} />}
      {!loading && !error && technicians.length === 0 && <EmptyState title="No technicians yet" text="Add your first technician." />}

      {technicians.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {technicians.map((technician) => (
            <div key={technician._id} className="rounded-xl bg-surface p-6">
              <div className="flex items-center justify-between">
                <span className="flex size-12 items-center justify-center rounded-full bg-ink text-lg font-semibold text-white">
                  {technician.name.charAt(0).toUpperCase()}
                </span>
                <span className="text-sm">
                  <RatingLabel rating={technician.rating} />
                </span>
              </div>
              <p className="mt-5 text-lg font-semibold">{technician.name}</p>
              <p className="truncate text-sm text-ink-3">{technician.email}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {technician.skills.length === 0 && <span className="text-sm text-ink-3">No skills listed</span>}
                {technician.skills.map((skill) => (
                  <span key={skill} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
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
