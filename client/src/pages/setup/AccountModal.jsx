import { useState } from 'react';
import toast from 'react-hot-toast';

import { createAccount } from '../../api/users';
import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Select from '../../components/Select';

const EMPTY_FORM = { name: '', email: '', phone: '', password: '', link: '' };

// Creates a manager, resident or owner account.
// link is what the account needs: { name: 'building' or 'flat', label, options }
export default function AccountModal({ role, link, onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    if (!form.link) {
      setErrors({ [link.name]: `Select a ${link.name}` });
      return;
    }
    setSaving(true);
    try {
      const { name, email, phone, password } = form;
      const res = await createAccount({ name, email, phone, password, role, [link.name]: form.link });
      toast.success(res.message);
      onCreated();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Add ${role}`} description="They log in with this email and starting password, and can change the password on their profile.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input label="Name *" name="name" value={form.name} onChange={handleChange} error={errors.name} />
        <Input label="Email *" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
        <Input label="Phone" name="phone" type="tel" value={form.phone} onChange={handleChange} error={errors.phone} />
        <Input label="Starting password *" name="password" placeholder="At least 8 characters" value={form.password} onChange={handleChange} error={errors.password} />
        <Select label={`${link.label} *`} name="link" placeholder={link.options.length > 0 ? `Select a ${link.name}` : `No free ${link.name}`} options={link.options} value={form.link} onChange={handleChange} error={errors[link.name]} />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Create account</Button>
        </div>
      </form>
    </Modal>
  );
}
