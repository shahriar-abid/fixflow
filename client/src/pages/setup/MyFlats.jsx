import { useEffect, useState } from 'react';

import { getMyFlats } from '../../api/buildings';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import ChecksModal from './ChecksModal';

// owner: the flats I own, who lives there and the move-in check
export default function MyFlats() {
  const [flats, setFlats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checksOf, setChecksOf] = useState(null);

  useEffect(() => {
    getMyFlats()
      .then((res) => setFlats(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load your flats" text={error} />;

  return (
    <div>
      <PageHeader title="My flats" subtitle="The flats you own and who lives in them." />
      {flats.length === 0 && <EmptyState title="No flats" text="The building manager links a flat to you." />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {flats.map((flat) => (
          <div key={flat._id} className="rounded-xl bg-surface p-6">
            <p className="text-xl font-semibold">Flat {flat.no}</p>
            <p className="text-sm text-ink-3">{flat.building.name}</p>
            <p className="mt-4 font-medium">{flat.occupant ? `${flat.occupant.name} lives here` : 'Vacant'}</p>
            <Button variant="secondary" size="sm" className="mt-5" onClick={() => setChecksOf(flat)}>Move-in check</Button>
          </div>
        ))}
      </div>

      {checksOf && <ChecksModal flat={checksOf} onClose={() => setChecksOf(null)} />}
    </div>
  );
}
