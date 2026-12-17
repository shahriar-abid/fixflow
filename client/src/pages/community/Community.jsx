import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { getBoard } from '../../api/community';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import Select from '../../components/Select';
import Tabs from '../../components/Tabs';
import Committee from './Committee';
import Complaints from './Complaints';
import Meetings from './Meetings';

const TABS = [
  { value: 'complaints', label: 'Complaints' },
  { value: 'meetings', label: 'Meetings' },
  { value: 'committee', label: 'Committee' },
];

// resident, owner and manager: the building's complaints, meetings and committee
export default function Community() {
  // kept in the address, so going back from a complaint returns to the same place
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'complaints';
  const selected = params.get('building') || undefined;

  const [board, setBoard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getBoard(selected)
      .then((res) => setBoard(res.data))
      .catch((err) => setError(err.message));
  }, [selected]);

  if (error) return <EmptyState title="Could not open the community page" text={error} />;
  if (!board) return <Loader />;

  const { buildings, building } = board;

  return (
    <div>
      <PageHeader title="Community" subtitle={`${buildings.find((one) => one._id === building).name}: problems that are not repairs, and decisions made together.`} />
      {buildings.length > 1 && (
        <Select
          name="building"
          aria-label="Building"
          className="mb-4 max-w-xs"
          value={building}
          onChange={(e) => setParams({ tab, building: e.target.value })}
          options={buildings.map((one) => ({ value: one._id, label: one.name }))}
        />
      )}
      <Tabs tabs={TABS} value={tab} onChange={(value) => setParams({ tab: value, building })} />

      {/* key: start fresh when the building changes */}
      {tab === 'complaints' && <Complaints key={building} board={board} />}
      {tab === 'meetings' && <Meetings key={building} board={board} />}
      {tab === 'committee' && <Committee key={building} board={board} />}
    </div>
  );
}
