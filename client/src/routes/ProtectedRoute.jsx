import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HOME_PATH } from '../constants';
import Loader from '../components/Loader';

// Usage in App.jsx:
//   <ProtectedRoute roles={['resident']}><MyRequests /></ProtectedRoute>
// Not logged in -> login page. Wrong role -> that user's own home page.
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) return <Loader fullPage />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={HOME_PATH[user.role]} replace />;

  return children;
}
