import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

import { useAuth } from '../../context/AuthContext';
import { addMeToo, getBuildingIssues, removeMeToo } from '../../api/requests';
import { formatDate } from '../../lib/format';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { placeLabel } from './requestOptions';

// open common-area requests of the resident's building, with a "Me too" button that toggles
export default function BuildingIssues() {
  const { user } = useAuth();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workingId, setWorkingId] = useState(''); // the issue whose button was pressed

  function load() {
    getBuildingIssues()
      .then((res) => setIssues(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  // the same button adds or removes, depending on whether it was pressed before
  async function handleMeToo(issue, alreadyPressed) {
    setWorkingId(issue._id);
    try {
      const res = alreadyPressed ? await removeMeToo(issue._id) : await addMeToo(issue._id);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorkingId('');
    }
  }

  if (loading) return <Loader />;
  if (error) return <EmptyState title="Could not load the building issues" text={error} />;

  return (
    <div>
      <h1 className="text-2xl font-bold">Building issues</h1>
      <p className="mb-6 mt-1 text-sm text-ink-3">
        Open common-area problems in {user.flat ? user.flat.building.name : 'your building'}. If one affects you too, press "Me too"
        instead of reporting it again.
      </p>

      {issues.length === 0 && <EmptyState title="No open issues" text="Nothing is reported in the common areas right now." />}

      <ul className="space-y-3">
        {issues.map((issue) => {
          const isMine = issue.reportedBy._id === user._id;
          // meToo is a list of user ids
          const alreadyPressed = issue.meToo.includes(user._id);
          // the reporter counts as affected too
          const affected = issue.meToo.length + 1;

          return (
            <li key={issue._id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-ink-3">{issue.code}</p>
                  <Link to={`/resident/requests/${issue._id}`} className="font-semibold hover:underline">
                    {issue.title}
                  </Link>
                  <p className="text-xs text-ink-3">
                    {placeLabel(issue)} · {issue.category} · reported by {isMine ? 'you' : issue.reportedBy.name} on {formatDate(issue.createdAt)}
                  </p>
                </div>
                <StatusBadge status={issue.status} />
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm">
                  <span className="font-semibold">{affected}</span> resident{affected === 1 ? '' : 's'} affected
                </p>
                {isMine && <p className="text-sm text-ink-3">You reported this.</p>}
                {!isMine && (
                  <Button variant="secondary" size="sm" loading={workingId === issue._id} onClick={() => handleMeToo(issue, alreadyPressed)}>
                    {alreadyPressed ? 'Remove me too' : 'Me too'}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
