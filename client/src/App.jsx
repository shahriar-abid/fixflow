import { Navigate, Route, Routes } from 'react-router-dom';

import { useAuth } from './context/AuthContext';
import { HOME_PATH } from './constants';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Loader from './components/Loader';

import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import RoleHome from './pages/RoleHome';
import NotFound from './pages/NotFound';

// Member-1: maintenance requests
import MyRequests from './pages/requests/MyRequests';
import NewRequest from './pages/requests/NewRequest';
import RequestDetail from './pages/requests/RequestDetail';
import EditRequest from './pages/requests/EditRequest';

// Login/Signup are only for visitors. A logged-in user is sent to their home.
function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loader fullPage />;
  if (user) return <Navigate to={HOME_PATH[user.role]} replace />;
  return children;
}

// "/" sends everyone to the right place
function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loader fullPage />;
  return <Navigate to={user ? HOME_PATH[user.role] : '/login'} replace />;
}

// Wraps a role's pages with the login + role check and the navbar layout
function roleLayout(role) {
  return (
    <ProtectedRoute roles={[role]}>
      <DashboardLayout />
    </ProtectedRoute>
  );
}

// ALL routes of the app live in this file.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />

      {/* Resident pages */}
      <Route path="/resident" element={roleLayout('resident')}>
        <Route index element={<RoleHome />} />
        {/* Member-1. React Router picks the most specific match, so
            /requests/new opens NewRequest, not RequestDetail with id "new" */}
        <Route path="requests" element={<MyRequests />} />
        <Route path="requests/new" element={<NewRequest />} />
        <Route path="requests/:id" element={<RequestDetail />} />
        <Route path="requests/:id/edit" element={<EditRequest />} />
      </Route>

      {/* Manager pages */}
      <Route path="/manager" element={roleLayout('manager')}>
        <Route index element={<RoleHome />} />
      </Route>

      {/* Technician pages */}
      <Route path="/technician" element={roleLayout('technician')}>
        <Route index element={<RoleHome />} />
      </Route>

      {/* Admin pages */}
      <Route path="/admin" element={roleLayout('admin')}>
        <Route index element={<RoleHome />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
