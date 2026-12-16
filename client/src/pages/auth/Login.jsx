import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { HOME_PATH } from '../../constants';
import AuthCard from './AuthCard';
import Input from '../../components/Input';
import Button from '../../components/Button';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({}); // { email: 'message', ... }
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
      navigate(HOME_PATH[user.role]);
    } catch (err) {
      // err is the server's body: { message, errors: [{ field, message }] }
      const fieldErrors = {};
      (err.errors || []).forEach((e) => (fieldErrors[e.field] = e.message));
      setErrors(fieldErrors);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard title="Log in" subtitle="Enter your email and password to continue.">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={handleChange} error={errors.email} />
        <Input label="Password" name="password" type="password" autoComplete="current-password" placeholder="Your password" value={form.password} onChange={handleChange} error={errors.password} />
        <Button type="submit" loading={submitting} className="w-full">
          Log in
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New resident?{' '}
        <Link to="/signup" className="font-semibold text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
