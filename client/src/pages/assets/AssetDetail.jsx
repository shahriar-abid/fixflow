import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Pencil } from 'lucide-react';

import { deleteAsset, getAsset, retireAsset } from '../../api/assets';
import { formatDate } from '../../lib/format';
import AssetQR from './AssetQR';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Detail from '../../components/Detail';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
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
      <PageHeader
        back={{ to: '/manager/assets', label: 'Assets' }}
        code={asset.code}
        title={asset.name}
        badge={<AssetStatusBadge status={asset.status} />}
        action={
          <>
            <Link to={`/assets/${id}/history`} className="inline-flex h-11 items-center rounded-full bg-muted px-5 font-semibold hover:bg-line">
              View history
            </Link>
            <AssetQR id={id} label={asset.code + ' - ' + asset.name} />
            <Button variant="secondary" onClick={() => navigate(`/manager/assets/${id}/edit`)}>
              <Pencil className="size-4" /> Edit
            </Button>
            {asset.status !== 'Retired' && (
              <Button variant="secondary" loading={working} onClick={handleRetire}>
                Retire
              </Button>
            )}
            {!hasHistory && (
              <Button variant="danger" loading={working} onClick={handleDelete}>
                Delete
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <Card title="Details">
          <dl className="grid gap-6 sm:grid-cols-2">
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
          {hasHistory && <p className="mt-6 text-sm text-ink-3">It has repair history, so it can be retired but not deleted.</p>}
        </Card>

        <Card className="min-w-0" title={`Repair history (${asset.repairs.length})`}>
          {!hasHistory && <p className="text-sm text-ink-3">No request has been linked to this asset yet.</p>}
          <ul className="divide-y divide-line">
            {asset.repairs.map((repair) => (
              <li key={repair._id} className="flex items-center justify-between gap-3 py-3 text-sm first:pt-0">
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
        </Card>
      </div>
    </div>
  );
}
