import { useState } from 'react';
import toast from 'react-hot-toast';

import { toFieldErrors } from '../../lib/errors';
import Button from '../../components/Button';
import Modal from '../../components/Modal';

// A window with a form. children(form, handleChange, errors) draws the fields,
// send(form) calls the API, onSaved runs when it worked.
export default function FormModal({ title, description, start, submitLabel, send, onSaved, onClose, children }) {
  const [form, setForm] = useState(start);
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
      const res = await send(form);
      toast.success(res.message);
      onSaved();
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={title} description={description}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="max-h-[60vh] space-y-4 overflow-y-auto p-1">{children(form, handleChange, errors, setForm)}</div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}
