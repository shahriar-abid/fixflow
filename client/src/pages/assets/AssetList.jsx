import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Plus } from 'lucide-react';

import { getAssets } from '../../api/assets';
import AssetQR from './AssetQR';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import ListRow from '../../components/ListRow';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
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
      <PageHeader title="Assets" subtitle="Machines and appliances in the common areas and inside flats." action={addButton} />

      {loading && <Loader />}
      {!loading && error && <EmptyState title="Could not load the assets" text={error} />}
      {!loading && !error && assets.length === 0 && (
        <EmptyState title="No assets yet" text="Add the building's lift, generator, pumps and the appliances in each flat." action={addButton} />
      )}

      {!loading && !error && assets.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
          {assets.map((asset) => (
            <ListRow
              key={asset._id}
              to={`/manager/assets/${asset._id}`}
              icon={Package}
              code={asset.code}
              title={asset.name}
              meta={
                <>
                  {asset.type} · {placeLabel(asset)} · Warranty <WarrantyLabel status={asset.warrantyStatus} /> · Next service <ServiceDue date={asset.nextServiceDue} />
                </>
              }
              right={<AssetStatusBadge status={asset.status} />}
              extra={<AssetQR id={asset._id} label={asset.code + ' - ' + asset.name} />}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
