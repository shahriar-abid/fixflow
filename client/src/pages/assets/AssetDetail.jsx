import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Pencil } from 'lucide-react';

import { deleteAsset, getAsset, retireAsset } from '../../api/assets';
import { formatDate } from '../../lib/format';
import AssetQR from './AssetQR';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { AssetStatusBadge, ServiceDue, WarrantyLabel, dateOrDash, placeLabel } from './assetBits';

export default function AssetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);

  useEffect(() => {
    getAsset(id)
      .then((res) => setAsset(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not open this asset" text={error} />;

  // an asset with repair history cannot be deleted, only retired
  const hasHistory = asset.repairs.length > 0;

  async function handleRetire() {
    if (!window.confirm(`Retire ${asset.name}? It stays in the list with its history.`)) return;
    setWorking(true);
    try {
      const res = await retireAsset(id);
      toast.success(res.message);
      // the retire answer has no repairs list, so keep the one already loaded
      setAsset({ ...res.data, repairs: asset.repairs });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete ${asset.name}? This cannot be undone.`)) return;
    setWorking(true);
    try {
      const res = await deleteAsset(id);
      toast.success(res.message);
      navigate('/manager/assets');
    } catch (err) {
      toast.error(err.message);
      setWorking(false);
    }
  }

  return (
    <div>
      <Link to="/manager/assets" className="text-sm font-semibold text-primary hover:underline">
        ← Back to Assets
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_300px]">
        <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-ink-3">{asset.code}</p>
              <h1 className="mt-1 text-xl font-bold sm:text-2xl">{asset.name}</h1>
            </div>
            <AssetStatusBadge status={asset.status} />
          </div>

          <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2">
            <Detail label="Type">{asset.type}</Detail>
            <Detail label="Where">
              {placeLabel(asset)}
              {asset.location ? ` · ${asset.location}` : ''}
            </Detail>
            <Detail label="Model">{asset.model || '-'}</Detail>
            <Detail label="Supplier">{asset.supplier ? asset.supplier.name : '-'}</Detail>
            <Detail label="Installed">{dateOrDash(asset.installDate)}</Detail>
            <Detail label="Warranty">
              <WarrantyLabel status={asset.warrantyStatus} />
              {asset.warrantyEnd ? ` · ends ${formatDate(asset.warrantyEnd)}` : ''}
            </Detail>
            <Detail label="Service every">{asset.serviceIntervalDays ? `${asset.serviceIntervalDays} days` : '-'}</Detail>
            <Detail label="Last service">{dateOrDash(asset.lastServiceDate)}</Detail>
            <Detail label="Next service due">
              <ServiceDue date={asset.nextServiceDue} />
            </Detail>
          </dl>

          <h2 className="mt-8 text-sm font-semibold">Repair history ({asset.repairs.length})</h2>
          {!hasHistory && <p className="mt-2 text-sm text-ink-3">No request has been linked to this asset yet.</p>}
          <ul className="mt-2 divide-y divide-line">
            {asset.repairs.map((repair) => (
              <li key={repair._id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{repair.title}</p>
                  <p className="text-xs text-ink-3">
                    <span className="font-mono">{repair.code}</span> · {formatDate(repair.createdAt)}
                  </p>
                </div>
                <StatusBadge status={repair.status} />
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-2 rounded-xl border border-line bg-surface p-5 lg:self-start">
          <h2 className="mb-2 font-semibold">Actions</h2>
          <div className="flex flex-wrap items-center gap-3">
            <AssetQR id={id} label={asset.code + ' - ' + asset.name} />
            <Link to={`/assets/${id}/history`} className="text-sm font-semibold text-primary hover:underline">View history</Link>
          </div>
          <Button variant="secondary" className="w-full" onClick={() => navigate(`/manager/assets/${id}/edit`)}>
            <Pencil className="size-4" /> Edit asset
          </Button>
          {asset.status !== 'Retired' && (
            <Button variant="secondary" className="w-full" loading={working} onClick={handleRetire}>
              Retire asset
            </Button>
          )}
          {!hasHistory && (
            <Button variant="danger" className="w-full" loading={working} onClick={handleDelete}>
              Delete asset
            </Button>
          )}
          {hasHistory && <p className="pt-2 text-xs text-ink-3">It has repair history, so it can be retired but not deleted.</p>}
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="mt-1 font-medium">{children}</dd>
    </div>
  );
}
