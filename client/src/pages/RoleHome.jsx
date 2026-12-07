import { useAuth } from '../context/AuthContext';

// placeholder home page, the same for every role for now
export default function RoleHome() {
  const { user } = useAuth();

  return (
    <div className="rounded-xl border border-line bg-surface p-6">
      <h1 className="text-xl font-bold">Welcome, {user.name}</h1>
      <p className="mt-1 text-sm capitalize text-ink-3">Signed in as {user.role}</p>

      {user.unit && (
        <p className="mt-4 text-sm text-ink-2">
          Your home: <span className="font-semibold">{user.unit.property?.name}</span>, unit{' '}
          <span className="font-semibold">{user.unit.unitNo}</span>
        </p>
      )}

      <p className="mt-4 text-sm text-ink-3">Your dashboard will appear here as features are added.</p>
    </div>
  );
}
