import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import { getMyFlat } from '../../api/buildings';
import { HOME_PATH } from '../../constants';
import { formatDate } from '../../lib/format';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import { AssetStatusBadge } from '../assets/assetBits';
import { Figure } from '../money/moneyBits';
import { taka } from '../quotes/quoteBits';
import ChecksModal from './ChecksModal';

// one flat I own: money, appliance condition and repair history
export default function MyFlat() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [showChecks, setShowChecks] = useState(false);

  useEffect(() => {
    getMyFlat(id)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <EmptyState title="Could not open this flat" text={error} />;
  if (!data) return <Loader />;

  const { flat, requests, assets } = data;

  return (
    <div>
      <PageHeader
        back={{ to: `${HOME_PATH[user.role]}/flats`, label: 'My flats' }}
        title={`Flat ${flat.no}`}
        subtitle={`${flat.building.name} · ${flat.occupant ? `${flat.occupant._id === user._id ? 'You live' : `${flat.occupant.name} lives`} here` : 'Vacant'}`}
        action={<Button variant="secondary" size="sm" onClick={() => setShowChecks(true)}>Move-in check</Button>}
      />

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Figure label="Rent collected" value={taka(flat.rentCollected)} />
          <Figure label="Repair costs billed to you" value={taka(flat.repairCosts)} />
          <Figure label="Open repairs" value={flat.openRepairs} />
        </div>

        <Card title="Appliances">
          {assets.length === 0 && <p className="text-sm text-ink-3">The manager has not listed any appliance for this flat.</p>}
          <ul className="divide-y divide-line">
            {assets.map((asset) => (
              <li key={asset._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{asset.name}</p>
                  <p className="text-sm text-ink-3">{[asset.type, asset.location].filter(Boolean).join(' · ')}</p>
                </div>
                <AssetStatusBadge status={asset.status} />
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Repair history">
          {requests.length === 0 && <p className="text-sm text-ink-3">Nothing was reported in this flat.</p>}
          <ul className="divide-y divide-line">
            {requests.map((request) => (
              <li key={request._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{request.title}</p>
                  <p className="text-sm text-ink-3"><span className="mono">{request.code}</span> · <span className="mono">{formatDate(request.createdAt)}</span></p>
                </div>
                <StatusBadge status={request.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {showChecks && <ChecksModal flat={flat} onClose={() => setShowChecks(false)} />}
    </div>
  );
}
