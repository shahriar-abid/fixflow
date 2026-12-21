import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { APP_NAME, HOME_PATH } from '../../constants';
import { toFieldErrors } from '../../lib/errors';
import AuthCard from './AuthCard';
import Input from '../../components/Input';
import Button from '../../components/Button';

export default function Login() {
  const { login } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name}`);
      // a QR code or a Telegram link was opened first: go back to that page
      const fromLink = /^\/(assets\/[a-f0-9]{24}\/history|[a-z]+\/requests\/[a-f0-9]{24})\/?$/i.test(state?.from);
      navigate(fromLink ? state.from : HOME_PATH[user.role], { replace: true });
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard title={`Log in to ${APP_NAME}`} subtitle="Enter your email and password to continue.">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={handleChange} error={errors.email} />
        <Input label="Password" name="password" type="password" autoComplete="current-password" placeholder="Your password" value={form.password} onChange={handleChange} error={errors.password} />
        <Button type="submit" loading={submitting} className="mt-2 w-full">
          Log in
        </Button>
      </form>
      <p className="mt-6 text-sm text-ink-3">
        No account? Ask your building manager to create one.
      </p>
    </AuthCard>
  );
}
