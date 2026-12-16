import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HOME_PATH } from '../constants';
import Loader from '../components/Loader';

// not logged in -> login page, wrong role -> that user's own home
export default function ProtectedRoute({ roles, children }) {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();

  if (loading) return <Loader fullPage />;
  if (!user) return <Navigate to="/login" state={{ from: pathname }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={HOME_PATH[user.role]} replace />;

  return children;
}
