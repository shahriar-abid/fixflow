import { useAuth } from '../context/AuthContext';

// placeholder home page, the same for every role for now
export default function RoleHome() {
  const { user } = useAuth();

  return (
    <div className="rounded-xl border border-line bg-surface p-6">
      <h1 className="text-xl font-bold">Welcome, {user.name}</h1>
      <p className="mt-1 text-sm text-ink-3">You are signed in as {user.role}.</p>
    </div>
  );
}
