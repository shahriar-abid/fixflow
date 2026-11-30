import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { TriangleAlert } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { createRequest } from '../../api/requests';
import { toFieldErrors } from '../../lib/errors';
import EmptyState from '../../components/EmptyState';
import RequestForm from './RequestForm';
import RequestSubmitted from './RequestSubmitted';

const EMPTY_FORM = { category: '', urgency: '', title: '', description: '' };

// Mockup 02 (the form) and mockup 03 (the "Request submitted" screen after it).
export default function NewRequest() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null); // the saved request, once submitted

  // Residents report problems in their own flat only (the server checks this too)
  if (!user.unit) {
    return <EmptyState title="No unit linked" text="Your account is not linked to a flat, so you cannot submit requests." />;
  }

  // After a successful submit, show the summary instead of the form
  if (created) {
    return <RequestSubmitted request={created} onSubmitAnother={() => setCreated(null)} />;
  }

  const location = {
    propertyId: user.unit.property._id,
    propertyName: user.unit.property.name,
    unitId: user.unit._id,
    unitLabel: `Unit ${user.unit.unitNo} · floor ${user.unit.floor}`,
  };

  async function handleSubmit({ values, newFiles }) {
    // Photos are files, so the body must be FormData (multipart), not JSON
    const formData = new FormData();
    formData.append('property', location.propertyId);
    formData.append('unit', location.unitId);
    formData.append('category', values.category);
    formData.append('urgency', values.urgency);
    formData.append('title', values.title);
    formData.append('description', values.description);
    newFiles.forEach((file) => formData.append('photos', file)); // same key for every photo

    setErrors({});
    setSubmitting(true);
    try {
      const res = await createRequest(formData);
      toast.success(res.message);
      setCreated(res.data);
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">New Maintenance Request</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell us what's wrong. Your property manager will review it and assign a technician.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <RequestForm
          location={location}
          initialValues={EMPTY_FORM}
          errors={errors}
          submitting={submitting}
          submitLabel="Submit Request"
          onSubmit={handleSubmit}
          onCancel={() => navigate('/resident/requests')}
        />

        {/* Side panel: what happens after submitting */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-3 font-semibold">What happens next?</h2>
            <ol className="space-y-3 text-sm">
              <NextStep title="You submit" text="You can still edit or cancel at this stage" active />
              <NextStep title="Manager reviews" text="A work order is created" />
              <NextStep title="Visit scheduled" text="A technician is given a time" />
              <NextStep title="Repair and verify" text="You confirm the fix and rate it" />
            </ol>
          </div>
          <div className="flex gap-3 rounded-xl border border-warning/30 bg-warning-soft p-4 text-sm text-warning">
            <TriangleAlert className="size-5 shrink-0" />
            <p>
              <span className="font-semibold">Gas leak, fire or flooding?</span> Call building emergency first, then
              submit a request.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function NextStep({ title, text, active = false }) {
  return (
    <li className="flex gap-3">
      <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${active ? 'bg-primary' : 'bg-line'}`} />
      <div>
        <p className={active ? 'font-semibold' : 'text-muted-foreground'}>{title}</p>
        <p className="text-xs text-muted-foreground">{text}</p>
      </div>
    </li>
  );
}
