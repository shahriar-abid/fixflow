import { Link } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import { HOME_PATH } from '../../constants';
import Detail from '../../components/Detail';
import { taka } from '../quotes/quoteBits';

// a card for each flat I own, opens the flat's page
export default function FlatCards({ flats }) {
  const { user } = useAuth();

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {flats.map((flat) => (
        <Link key={flat._id} to={`${HOME_PATH[user.role]}/flats/${flat._id}`} className="rounded-xl bg-surface p-6 transition-colors hover:bg-white/60">
          <p className="text-xl font-semibold">Flat {flat.no}</p>
          <p className="text-sm text-ink-3">{flat.building.name}</p>
          <p className="mt-4 font-medium">{flat.occupant ? `${flat.occupant._id === user._id ? 'You live' : `${flat.occupant.name} lives`} here` : 'Vacant'}</p>
          <dl className="mt-5 grid grid-cols-2 gap-4">
            <Detail label="Rent collected">{taka(flat.rentCollected)}</Detail>
            <Detail label="Repair costs">{taka(flat.repairCosts)}</Detail>
            <Detail label="Open repairs">{flat.openRepairs}</Detail>
          </dl>
        </Link>
      ))}
    </div>
  );
}
