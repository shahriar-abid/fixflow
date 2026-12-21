import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';

import { getAssets } from '../../api/assets';
import AssetQR from './AssetQR';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import { AssetStatusBadge, ServiceDue, WarrantyLabel, placeLabel } from './assetBits';

export default function AssetList() {
  const navigate = useNavigate();

  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getAssets()
      .then((res) => setAssets(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const addButton = (
    <Button onClick={() => navigate('/manager/assets/new')}>
      <Plus className="size-4" /> Add asset
    </Button>
  );

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Assets</h1>
          <p className="mt-1 text-sm text-ink-3">Machines and appliances in the common areas and inside flats.</p>
        </div>
        {addButton}
      </div>

      {loading && <Loader />}
      {!loading && error && <EmptyState title="Could not load the assets" text={error} />}
      {!loading && !error && assets.length === 0 && (
        <EmptyState title="No assets yet" text="Add the building's lift, generator, pumps and the appliances in each flat." action={addButton} />
      )}

      {!loading && !error && assets.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {assets.map((asset) => (
            <li key={asset._id} className="sm:flex sm:items-center">
              <Link to={`/manager/assets/${asset._id}`} className="block min-w-0 flex-1 p-4 hover:bg-page">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-ink-3">{asset.code}</p>
                    <p className="truncate font-semibold">{asset.name}</p>
                    <p className="text-xs text-ink-3">
                      {asset.type} · {placeLabel(asset)}
                    </p>
                  </div>
                  <AssetStatusBadge status={asset.status} />
                </div>
                <div className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                  <p>
                    <span className="text-ink-3">Warranty: </span>
                    <WarrantyLabel status={asset.warrantyStatus} />
                  </p>
                  <p>
                    <span className="text-ink-3">Next service: </span>
                    <ServiceDue date={asset.nextServiceDue} />
                  </p>
                </div>
              </Link>
              <div className="px-4 pb-4 sm:py-4">
                <AssetQR id={asset._id} label={asset.code + ' - ' + asset.name} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
