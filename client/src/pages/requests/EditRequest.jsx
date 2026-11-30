import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Info } from 'lucide-react';

import { getRequest, updateRequest } from '../../api/requests';
import { toFieldErrors } from '../../lib/errors';
import { REQUEST_STATUS } from '../../constants';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import RequestForm from './RequestForm';

// Mockup 05: change a request while it is still Submitted.
export default function EditRequest() {
  const { id } = useParams(); // from the URL /resident/requests/:id/edit
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getRequest(id)
      .then((res) => setRequest(res.data))
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loader />;

  if (loadError) {
    return (
      <EmptyState
        title="Could not open this request"
        text={loadError}
        action={<Button variant="secondary" onClick={() => navigate('/resident/requests')}>Back to My Requests</Button>}
      />
    );
  }

  // The server also refuses (409), but there is no point showing the form
  if (request.status !== REQUEST_STATUS.SUBMITTED) {
    return (
      <EmptyState
        title="This request can no longer be edited"
        text={`It is ${request.status}. Requests can only be edited while they are ${REQUEST_STATUS.SUBMITTED}.`}
        action={<Button variant="secondary" onClick={() => navigate(`/resident/requests/${id}`)}>View request</Button>}
      />
    );
  }

  async function handleSubmit({ values, newFiles, removedPhotoIds }) {
    const formData = new FormData();
    formData.append('category', values.category);
    formData.append('urgency', values.urgency);
    formData.append('title', values.title);
    formData.append('description', values.description);
    newFiles.forEach((file) => formData.append('photos', file));
    removedPhotoIds.forEach((publicId) => formData.append('removePhotos', publicId));

    setErrors({});
    setSaving(true);
    try {
      const res = await updateRequest(id, formData);
      toast.success(res.message);
      navigate(`/resident/requests/${id}`);
    } catch (err) {
      setErrors(toFieldErrors(err));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <Link to={`/resident/requests/${id}`} className="text-sm font-semibold text-primary hover:underline">
        ← Back to request
      </Link>

      <div className="mb-6 mt-3">
        <p className="font-mono text-xs text-muted-foreground">{request.code}</p>
        <h1 className="text-2xl font-bold">Edit Request</h1>
        <p className="mt-1 text-sm text-muted-foreground">Update the details before your manager reviews it.</p>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary-soft p-4 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          You can edit this request only while it is <StatusBadge status={REQUEST_STATUS.SUBMITTED} />. Once the
          manager starts reviewing it, editing is locked.
        </p>
      </div>

      <div className="max-w-3xl">
        <RequestForm
          location={{
            propertyId: request.property._id,
            propertyName: request.property.name,
            unitId: request.unit._id,
            unitLabel: `Unit ${request.unit.unitNo} · floor ${request.unit.floor}`,
          }}
          initialValues={{
            category: request.category,
            urgency: request.urgency,
            title: request.title,
            description: request.description,
          }}
          existingPhotos={request.photos}
          errors={errors}
          submitting={saving}
          submitLabel="Save changes"
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/resident/requests/${id}`)}
        />
      </div>
    </div>
  );
}
