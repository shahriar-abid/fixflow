import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { TriangleAlert } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { createRequest, getMyFlatAssets } from '../../api/requests';
import { toFieldErrors } from '../../lib/errors';
import EmptyState from '../../components/EmptyState';
import RequestForm from './RequestForm';
import RequestSubmitted from './RequestSubmitted';

const EMPTY_FORM = {
  scope: 'flat',
  area: '',
  floor: '',
  asset: '',
  category: '',
  priority: '',
  title: '',
  description: '',
  preferredTech: '',
  handler: 'manager',
};

export default function NewRequest() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null); // the saved request
  const [assets, setAssets] = useState([]);

  // the picker is optional, so a failed load just leaves it empty
  useEffect(() => {
    getMyFlatAssets()
      .then((res) => setAssets(res.data))
      .catch(() => setAssets([]));
  }, []);

  if (!user.flat) {
    return <EmptyState title="No flat linked" text="Your account is not linked to a flat, so you cannot submit requests." />;
  }

  if (created) {
    return <RequestSubmitted request={created} onSubmitAnother={() => setCreated(null)} />;
  }

  async function handleSubmit({ values, newFiles }) {
    // photos are files, so FormData instead of JSON
    const formData = new FormData();
    for (const name of Object.keys(values)) {
      formData.append(name, values[name]);
    }
    newFiles.forEach((file) => formData.append('photos', file));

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
        <h1 className="text-2xl font-bold">Report an issue</h1>
        <p className="mt-1 text-sm text-ink-3">
          In your flat or in a common area of {user.flat.building.name}. Your building manager will review it.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <RequestForm
          flatLabel={`${user.flat.building.name} · Flat ${user.flat.no}`}
          initialValues={EMPTY_FORM}
          assets={assets}
          errors={errors}
          submitting={submitting}
          submitLabel="Submit Request"
          onSubmit={handleSubmit}
          onCancel={() => navigate('/resident/requests')}
        />

        <aside className="space-y-4">
          <div className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-3 font-semibold">What happens next?</h2>
            <ol className="space-y-3 text-sm">
              <NextStep title="You submit" text="You can still edit or cancel at this stage" active />
              <NextStep title="Manager reviews" text="Approved, or rejected with a reason" />
              <NextStep title="Vendor inspects" text="A technician visits and posts a quote" />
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
        <p className={active ? 'font-semibold' : 'text-ink-3'}>{title}</p>
        <p className="text-xs text-ink-3">{text}</p>
      </div>
    </li>
  );
}
