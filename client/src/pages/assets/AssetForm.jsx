import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { createAsset, getAsset, getSuppliers, updateAsset } from '../../api/assets';
import { getFlats } from '../../api/buildings';
import { ASSET_STATUSES, ASSET_TYPES } from '../../constants';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Loader from '../../components/Loader';
import Select from '../../components/Select';

const EMPTY_FORM = {
  name: '',
  type: '',
  flat: '',
  location: '',
  model: '',
  installDate: '',
  warrantyEnd: '',
  supplier: '',
  serviceIntervalDays: '',
  lastServiceDate: '',
  status: 'Working',
};

// a date input wants "2026-12-07", the server sends a full date-time
function dateValue(value) {
  return value ? value.slice(0, 10) : '';
}

// one page for both: /manager/assets/new and /manager/assets/:id/edit
export default function AssetForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [flats, setFlats] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const flatsRes = await getFlats(user.building._id);
        const suppliersRes = await getSuppliers();
        setFlats(flatsRes.data);
        setSuppliers(suppliersRes.data);

        if (isEdit) {
          const asset = (await getAsset(id)).data;
          setForm({
            name: asset.name,
            type: asset.type,
            flat: asset.flat ? asset.flat._id : '',
            location: asset.location || '',
            model: asset.model || '',
            installDate: dateValue(asset.installDate),
            warrantyEnd: dateValue(asset.warrantyEnd),
            supplier: asset.supplier ? asset.supplier._id : '',
            serviceIntervalDays: asset.serviceIntervalDays || '',
            lastServiceDate: dateValue(asset.lastServiceDate),
            status: asset.status,
          });
        }
      } catch (err) {
        setLoadError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, isEdit, user.building._id]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const res = isEdit ? await updateAsset(id, form) : await createAsset(form);
      toast.success(res.message);
      navigate(`/manager/assets/${res.data._id}`);
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader />;
  if (loadError) return <EmptyState title="Could not open the form" text={loadError} />;

  const backTo = isEdit ? `/manager/assets/${id}` : '/manager/assets';

  return (
    <div className="max-w-2xl">
      <Link to={backTo} className="text-sm font-semibold text-primary hover:underline">
        ← Back
      </Link>
      <h1 className="mb-6 mt-3 text-2xl font-bold">{isEdit ? 'Edit asset' : 'Add asset'}</h1>

      <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <Input label="Name *" name="name" placeholder="e.g. Passenger lift 1" maxLength={80} value={form.name} onChange={handleChange} error={errors.name} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Type *"
            name="type"
            value={form.type}
            onChange={handleChange}
            placeholder="Select a type"
            options={ASSET_TYPES.map((type) => ({ value: type, label: type }))}
            error={errors.type}
          />
          <Select
            label="Where"
            name="flat"
            value={form.flat}
            onChange={handleChange}
            placeholder="Common area"
            options={flats.map((flat) => ({ value: flat._id, label: `Flat ${flat.no}` }))}
            error={errors.flat}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Location" name="location" placeholder="e.g. Roof, Master bedroom" maxLength={120} value={form.location} onChange={handleChange} error={errors.location} />
          <Input label="Brand and model" name="model" maxLength={80} value={form.model} onChange={handleChange} error={errors.model} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Install date" name="installDate" type="date" value={form.installDate} onChange={handleChange} error={errors.installDate} />
          <Input label="Warranty ends" name="warrantyEnd" type="date" value={form.warrantyEnd} onChange={handleChange} error={errors.warrantyEnd} />
        </div>

        <Select
          label="Supplier"
          name="supplier"
          value={form.supplier}
          onChange={handleChange}
          placeholder="No supplier"
          options={suppliers.map((vendor) => ({ value: vendor._id, label: vendor.name }))}
          error={errors.supplier}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Service every (days)" name="serviceIntervalDays" type="number" min="1" value={form.serviceIntervalDays} onChange={handleChange} error={errors.serviceIntervalDays} />
          <Input label="Last service date" name="lastServiceDate" type="date" value={form.lastServiceDate} onChange={handleChange} error={errors.lastServiceDate} />
        </div>

        {isEdit && (
          <Select
            label="Status"
            name="status"
            value={form.status}
            onChange={handleChange}
            options={ASSET_STATUSES.map((status) => ({ value: status, label: status }))}
            error={errors.status}
          />
        )}

        <p className="text-xs text-ink-3">Warranty status and the next service date are worked out from these dates.</p>

        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => navigate(backTo)}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEdit ? 'Save changes' : 'Add asset'}
          </Button>
        </div>
      </form>
    </div>
  );
}
