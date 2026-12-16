import { useAuth } from '../context/AuthContext';

// Temporary landing page for every role.
// Each member replaces their role's home with a real page in App.jsx.
export default function RoleHome() {
  const { user } = useAuth();

  return (
    <div className="rounded-xl border border-line bg-surface p-6">
      <h1 className="text-xl font-bold">Welcome, {user.name}</h1>
      <p className="mt-1 text-sm capitalize text-muted-foreground">Signed in as {user.role}</p>

      {user.unit && (
        <p className="mt-4 text-sm text-ink-2">
          Your home: <span className="font-semibold">{user.unit.property?.name}</span>, unit{' '}
          <span className="font-semibold">{user.unit.unitNo}</span>
        </p>
      )}

      <p className="mt-4 text-sm text-muted-foreground">Your dashboard will appear here as features are added.</p>
    </div>
  );
}
