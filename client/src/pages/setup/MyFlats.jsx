import { useEffect, useState } from 'react';

import { getMyFlats } from '../../api/buildings';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import FlatCards from './FlatCards';

// the flats I own, for an owner or a resident who owns flats
export default function MyFlats() {
  const [flats, setFlats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyFlats()
      .then((res) => setFlats(res.data))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <EmptyState title="Could not load your flats" text={error} />;
  if (!flats) return <Loader />;

  return (
    <div>
      <PageHeader title="My flats" subtitle="The flats you own. Open one to see its repairs, appliances and move-in check." />
      {flats.length === 0 && <EmptyState title="No flats" text="The building manager links a flat to you." />}
      <FlatCards flats={flats} />
    </div>
  );
}
