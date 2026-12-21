import { useState } from 'react';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { changePassword } from '../../api/auth';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import TelegramCard from './TelegramCard';

const EMPTY_FORM = { currentPassword: '', newPassword: '' };

export default function Profile() {
  const { user } = useAuth();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const res = await changePassword(form);
      toast.success(res.message);
      setForm(EMPTY_FORM);
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-md space-y-6">
      <Card title={user.name} subtitle={`${user.email} · ${user.role}`} />
      {user.role === 'resident' && <TelegramCard />}

      <Card title="Change password">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input label="Current password" name="currentPassword" type="password" autoComplete="current-password" value={form.currentPassword} onChange={handleChange} error={errors.currentPassword} />
          <Input label="New password" name="newPassword" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={form.newPassword} onChange={handleChange} error={errors.newPassword} />
          <Button type="submit" loading={saving}>
            Change password
          </Button>
        </form>
      </Card>
    </div>
  );
}
