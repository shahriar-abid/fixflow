import { useState } from 'react';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { changePassword } from '../../api/auth';
import { MIN_PASSWORD, TELEGRAM_ROLES } from '../../constants';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import PageHeader from '../../components/PageHeader';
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
    <div>
      <PageHeader title="Profile" subtitle="Your account details and password." />

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <div className="box p-8 text-center lg:self-start">
          <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-primary text-3xl font-bold text-white">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <p className="mt-5 text-xl font-semibold">{user.name}</p>
          <p className="text-ink-3">{user.email}</p>
          <span className="mt-4 inline-flex rounded-full bg-muted px-3 py-1 text-sm font-semibold capitalize">{user.role}</span>
        </div>

        <Card title="Change password" subtitle={`Use at least ${MIN_PASSWORD} characters.`}>
          <form onSubmit={handleSubmit} className="max-w-md space-y-4" noValidate>
            <Input label="Current password" name="currentPassword" type="password" autoComplete="current-password" value={form.currentPassword} onChange={handleChange} error={errors.currentPassword} />
            <Input label="New password" name="newPassword" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={form.newPassword} onChange={handleChange} error={errors.newPassword} />
            <Button type="submit" loading={saving}>
              Change password
            </Button>
          </form>
        </Card>

        {TELEGRAM_ROLES.includes(user.role) && (
          <div className="lg:col-start-2">
            <TelegramCard />
          </div>
        )}
      </div>
    </div>
  );
}
