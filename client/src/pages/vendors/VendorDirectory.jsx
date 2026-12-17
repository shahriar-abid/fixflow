import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';

import { getVendors } from '../../api/vendors';
import { createAccount } from '../../api/users';
import { CATEGORIES } from '../../constants';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import PageHeader from '../../components/PageHeader';
import RatingLabel from './RatingLabel';

const EMPTY_FORM = { name: '', email: '', phone: '', password: '', services: [] };

export default function VendorDirectory() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function load() {
    getVendors()
      .then((res) => setVendors(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  // tick or untick one service
  function toggleService(service) {
    if (form.services.includes(service)) {
      setForm({ ...form, services: form.services.filter((s) => s !== service) });
    } else {
      setForm({ ...form, services: [...form.services, service] });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const res = await createAccount({ ...form, role: 'vendor' });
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
        title="Vendors"
        subtitle="Outside repair companies, their services, technicians and ratings."
        action={
          <Button onClick={() => setShowForm(true)}>
            <Plus className="size-4" /> Add vendor
          </Button>
        }
      />

      {loading && <Loader />}
      {!loading && error && <EmptyState title="Could not load the vendors" text={error} />}
      {!loading && !error && vendors.length === 0 && <EmptyState title="No vendors yet" text="Add the first vendor account." />}

      <div className="grid gap-4 md:grid-cols-2">
        {vendors.map((vendor) => (
          <div key={vendor._id} className="rounded-xl bg-surface p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ink text-lg font-bold text-white">
                  {vendor.name.charAt(0)}
                </span>
                <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold">{vendor.name}</h2>
                <p className="truncate text-sm text-ink-3">
                  {vendor.phone || 'No phone'} · {vendor.email}
                </p>
                </div>
              </div>
              <p className="shrink-0 text-sm">
                <RatingLabel rating={vendor.rating} />
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {vendor.services.map((service) => (
                <span key={service} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                  {service}
                </span>
              ))}
            </div>

            <h3 className="mt-6 border-t border-line pt-5 text-sm font-semibold">Technicians ({vendor.technicians.length})</h3>
            {vendor.technicians.length === 0 && <p className="mt-1 text-sm text-ink-3">None added yet.</p>}
            <ul className="mt-2 space-y-2 text-sm">
              {vendor.technicians.map((technician) => (
                <li key={technician._id} className="flex justify-between gap-3">
                  <span>
                    {technician.name} <span className="text-xs text-ink-3">{technician.skills.join(', ')}</span>
                  </span>
                  <RatingLabel rating={technician.rating} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Add vendor" description="The vendor logs in with this email and starting password, then adds its own technicians.">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input label="Company name *" name="name" value={form.name} onChange={handleChange} error={errors.name} />
          <Input label="Email *" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
          <Input label="Phone" name="phone" type="tel" value={form.phone} onChange={handleChange} error={errors.phone} />
          <Input label="Starting password *" name="password" placeholder="At least 8 characters" value={form.password} onChange={handleChange} error={errors.password} />

          <div>
            <p className="mb-2 text-sm font-medium text-ink">Services *</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {CATEGORIES.map((service) => (
                <label key={service} className="flex items-center gap-1.5 text-sm">
                  <input type="checkbox" checked={form.services.includes(service)} onChange={() => toggleService(service)} />
                  {service}
                </label>
              ))}
            </div>
            {errors.services && <p className="mt-1 text-xs text-danger">{errors.services}</p>}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create vendor account
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
