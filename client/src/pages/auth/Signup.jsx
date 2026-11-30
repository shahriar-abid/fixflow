import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { getProperties, getUnits } from '../../api/properties';
import { HOME_PATH } from '../../constants';
import AuthCard from './AuthCard';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Button from '../../components/Button';

// Residents create their own account and pick the flat they live in.
// Managers and technicians are created by the admin.
export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', property: '', unit: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [properties, setProperties] = useState([]);
  const [units, setUnits] = useState([]);

  // Load the buildings once
  useEffect(() => {
    getProperties()
      .then((res) => setProperties(res.data))
      .catch((err) => toast.error(err.message));
  }, []);

  // Load the flats whenever a different building is chosen
  useEffect(() => {
    setUnits([]);
    if (!form.property) return;
    getUnits(form.property)
      .then((res) => setUnits(res.data))
      .catch((err) => toast.error(err.message));
  }, [form.property]);

  function handleChange(e) {
    const { name, value } = e.target;
    // Changing the building clears the chosen flat
    setForm(name === 'property' ? { ...form, property: value, unit: '' } : { ...form, [name]: value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    try {
      const { property, ...body } = form; // the server only needs the unit
      const user = await signup(body);
      toast.success('Account created');
      navigate(HOME_PATH[user.role]);
    } catch (err) {
      const fieldErrors = {};
      (err.errors || []).forEach((e) => (fieldErrors[e.field] = e.message));
      setErrors(fieldErrors);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard title="Create your account" subtitle="For residents. Pick the building and flat you live in.">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input label="Full name" name="name" autoComplete="name" placeholder="Your name" value={form.name} onChange={handleChange} error={errors.name} />
        <Input label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={handleChange} error={errors.email} />
        <Input label="Phone (optional)" name="phone" type="tel" autoComplete="tel" placeholder="01XXXXXXXXX" value={form.phone} onChange={handleChange} error={errors.phone} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Property"
            name="property"
            value={form.property}
            onChange={handleChange}
            placeholder="Select a property"
            options={properties.map((p) => ({ value: p._id, label: `${p.name} (${p.area})` }))}
          />
          <Select
            label="Unit"
            name="unit"
            value={form.unit}
            onChange={handleChange}
            disabled={!form.property}
            placeholder={form.property ? 'Select a unit' : 'Pick a property first'}
            options={units.map((u) => ({ value: u._id, label: `${u.unitNo} (floor ${u.floor})` }))}
            error={errors.unit}
          />
        </div>

        <Input label="Password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={form.password} onChange={handleChange} error={errors.password} />

        <Button type="submit" loading={submitting} className="w-full">
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
