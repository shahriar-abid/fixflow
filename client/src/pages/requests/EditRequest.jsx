import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Info } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { getMyFlatAssets, getRequest, updateRequest } from '../../api/requests';
import { toFieldErrors } from '../../lib/errors';
import { REQUEST_STATUS } from '../../constants';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import RequestForm from './RequestForm';

export default function EditRequest() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [assets, setAssets] = useState([]);

  useEffect(() => {
    getMyFlatAssets()
      .then((res) => setAssets(res.data))
      .catch(() => setAssets([]));
  }, []);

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

  const isMine = request.reportedBy._id === user._id;
  const isRejected = request.status === REQUEST_STATUS.REJECTED;
  const canEdit = isMine && (request.status === REQUEST_STATUS.SUBMITTED || isRejected);

  // the server refuses too (403 or 409)
  if (!canEdit) {
    return (
      <EmptyState
        title="This request cannot be edited"
        text={`Only your own requests can be edited, and only while they are ${REQUEST_STATUS.SUBMITTED} or ${REQUEST_STATUS.REJECTED}.`}
        action={<Button variant="secondary" onClick={() => navigate(`/resident/requests/${id}`)}>View request</Button>}
      />
    );
  }

  async function handleSubmit({ values, newFiles, removedPhotoIds }) {
    const formData = new FormData();
    for (const name of Object.keys(values)) {
      formData.append(name, values[name]);
    }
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
        <p className="font-mono text-xs text-ink-3">{request.code}</p>
        <h1 className="text-2xl font-bold">{isRejected ? 'Edit and resend' : 'Edit Request'}</h1>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary-soft p-4 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        {isRejected ? (
          <p>
            The manager rejected this request: <span className="font-semibold">{request.rejectReason}</span> Fix it
            here and it goes back to the manager with the same code.
          </p>
        ) : (
          <p>You can edit this request until the manager approves or rejects it.</p>
        )}
      </div>

      <div className="max-w-3xl">
        <RequestForm
          flatLabel={request.flat ? `${request.building.name} · Flat ${request.flat.no}` : ''}
          initialValues={{
            scope: request.scope,
            area: request.area || '',
            floor: request.floor || '',
            asset: request.asset ? request.asset._id : '',
            category: request.category,
            priority: request.priority,
            title: request.title,
            description: request.description,
            preferredTech: request.preferredTech || '',
            handler: request.handler,
          }}
          scopeLocked
          assets={assets}
          existingPhotos={request.photos}
          errors={errors}
          submitting={saving}
          submitLabel={isRejected ? 'Save and resend' : 'Save changes'}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/resident/requests/${id}`)}
        />
      </div>
    </div>
  );
}
