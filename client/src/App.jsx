import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { useAuth } from './context/AuthContext';
import { HOME_PATH } from './constants';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Loader from './components/Loader';

import Login from './pages/auth/Login';
import RoleHome from './pages/home/RoleHome';
import NotFound from './pages/NotFound';
import Profile from './pages/profile/Profile';

// Member-1
import MyRequests from './pages/requests/MyRequests';
import NewRequest from './pages/requests/NewRequest';
import RequestDetail from './pages/requests/RequestDetail';
import EditRequest from './pages/requests/EditRequest';
import RequestView from './pages/requests/RequestView';
import BuildingIssues from './pages/requests/BuildingIssues';

// Member-3
import AssetList from './pages/assets/AssetList';
import AssetDetail from './pages/assets/AssetDetail';
import AssetForm from './pages/assets/AssetForm';
import PartList from './pages/parts/PartList';


// Member-4
import VendorDirectory from './pages/vendors/VendorDirectory';
import MyTechnicians from './pages/vendors/MyTechnicians';
import QuoteList from './pages/quotes/QuoteList';
import QuoteCompare from './pages/quotes/QuoteCompare';
import JobsToQuote from './pages/quotes/JobsToQuote';
import CostList from './pages/costs/CostList';
import JobCost from './pages/costs/JobCost';
import BuildingFund from './pages/costs/BuildingFund';
import Analytics from './pages/analytics/Analytics';
// Member-2
import ReviewList from './pages/dispatch/ReviewList';
import ReviewRequest from './pages/dispatch/ReviewRequest';
import VendorJobs from './pages/dispatch/VendorJobs';
import DailyTask from './pages/dispatch/DailyTask';
import WorkProgress from './pages/dispatch/WorkProgress';
// Setup: buildings, flats, people, move-in check
import AdminPeople from './pages/setup/AdminPeople';
import Buildings from './pages/setup/Buildings';
import Community from './pages/community/Community';
import ComplaintDetail from './pages/community/ComplaintDetail';
import Finance from './pages/money/Finance';
import MyMoney from './pages/money/MyMoney';
import Flats from './pages/setup/Flats';
import MoveInCheck from './pages/setup/MoveInCheck';
import MyFlat from './pages/setup/MyFlat';
import MyFlats from './pages/setup/MyFlats';

const MaintenancePost = lazy(() => import('./pages/MaintenancePost'));
const MaintenanceHistory = lazy(() => import('./pages/assets/MaintenanceHistory'));
const WeatherInspection = lazy(() => import('./pages/WeatherInspection'));

// the login page is for visitors; a logged-in user goes to their home
function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loader fullPage />;
  if (user) return <Navigate to={HOME_PATH[user.role]} replace />;
  return children;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loader fullPage />;
  return <Navigate to={user ? HOME_PATH[user.role] : '/login'} replace />;
}

// login check + role check + navbar around a role's pages
function roleLayout(role) {
  return (
    <ProtectedRoute roles={[role]}>
      <DashboardLayout />
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />

      <Route element={<ProtectedRoute roles={['manager', 'technician']}><DashboardLayout /></ProtectedRoute>}>
        <Route path="/assets/:id/history" element={<Suspense fallback={<Loader />}><MaintenanceHistory /></Suspense>} />
      </Route>

      <Route element={<ProtectedRoute roles={['resident', 'owner', 'manager']}><DashboardLayout /></ProtectedRoute>}>
        <Route path="/community" element={<Community />} />
        <Route path="/community/complaints/:id" element={<ComplaintDetail />} />
        <Route path="/maintenance-posts" element={<Suspense fallback={<Loader />}><MaintenancePost /></Suspense>} />
      </Route>

      {/* any logged-in user */}
      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route path="/profile" element={<Profile />} />
      </Route>

      {/* Resident pages */}
      <Route path="/resident" element={roleLayout('resident')}>
        <Route index element={<RoleHome />} />
        {/* Member-1 */}
        <Route path="requests" element={<MyRequests />} />
        <Route path="requests/new" element={<NewRequest />} />
        <Route path="requests/:id" element={<RequestDetail />} />
        <Route path="requests/:id/edit" element={<EditRequest />} />
        <Route path="issues" element={<BuildingIssues />} />
        <Route path="move-in" element={<MoveInCheck />} />
        <Route path="money" element={<MyMoney />} />
        {/* a resident can also own flats */}
        <Route path="flats" element={<MyFlats />} />
        <Route path="flats/:id" element={<MyFlat />} />

        {/* Member-4 */}
        <Route path="quotes" element={<QuoteList />} />
        <Route path="quotes/:requestId" element={<QuoteCompare />} />
        <Route path="costs" element={<CostList />} />
        <Route path="costs/:requestId" element={<JobCost />} />
      </Route>

      {/* Manager pages */}
      <Route path="/manager" element={roleLayout('manager')}>
        <Route index element={<RoleHome />} />
        {/* Member-1 */}
        <Route path="requests/:id/activity" element={<RequestView />} />
        {/* Member-2 */}
        <Route path="requests" element={<ReviewList />} />
        <Route path="requests/:id" element={<ReviewRequest />} />
        {/* Member-3 */}
        <Route path="weather" element={<Suspense fallback={<Loader />}><WeatherInspection /></Suspense>} />
        <Route path="assets" element={<AssetList />} />
        <Route path="assets/new" element={<AssetForm />} />
        <Route path="assets/:id" element={<AssetDetail />} />
        <Route path="assets/:id/edit" element={<AssetForm />} />
        <Route path="parts" element={<PartList />} />
        <Route path="flats" element={<Flats />} />

        {/* Member-4 */}
        <Route path="vendors" element={<VendorDirectory />} />
        <Route path="quotes" element={<QuoteList />} />
        <Route path="quotes/:requestId" element={<QuoteCompare />} />
        <Route path="costs" element={<CostList />} />
        <Route path="costs/:requestId" element={<JobCost />} />
        <Route path="fund" element={<BuildingFund />} />
        <Route path="analytics" element={<Analytics />} />
      </Route>

      {/* Owner pages */}
      <Route path="/owner" element={roleLayout('owner')}>
        <Route index element={<RoleHome />} />
        <Route path="flats" element={<MyFlats />} />
        <Route path="flats/:id" element={<MyFlat />} />
        <Route path="money" element={<MyMoney />} />
        {/* Member-4 */}
        <Route path="quotes" element={<QuoteList />} />
        <Route path="quotes/:requestId" element={<QuoteCompare />} />
        <Route path="costs" element={<CostList />} />
        <Route path="costs/:requestId" element={<JobCost />} />
      </Route>

      {/* Vendor pages */}
      <Route path="/vendor" element={roleLayout('vendor')}>
        <Route index element={<RoleHome />} />
        {/* Member-1 */}
        <Route path="requests/:id" element={<RequestView />} />
        {/* Member-4 */}
        <Route path="technicians" element={<MyTechnicians />} />
        <Route path="quotes" element={<QuoteList />} />
        <Route path="quotes/:requestId" element={<QuoteCompare />} />
        <Route path="costs" element={<CostList />} />
        <Route path="costs/:requestId" element={<JobCost />} />
        {/* Member-2 */}
        <Route path="jobs" element={<VendorJobs />} />
      </Route>

      {/* Technician pages */}
      <Route path="/technician" element={roleLayout('technician')}>
        <Route index element={<RoleHome />} />
        <Route path="weather" element={<Suspense fallback={<Loader />}><WeatherInspection /></Suspense>} />
        <Route path="daily-task" element={<DailyTask />} />
        <Route path="requests/:id/work" element={<WorkProgress />} />
        {/* Member-1 */}
        <Route path="requests/:id" element={<RequestView />} />
        {/* Member-4 */}
        <Route path="jobs" element={<JobsToQuote />} />
        <Route path="quotes" element={<QuoteList />} />
        <Route path="quotes/:requestId" element={<QuoteCompare />} />
        <Route path="costs" element={<CostList />} />
        <Route path="costs/:requestId" element={<JobCost />} />
      </Route>

      {/* Admin pages */}
      <Route path="/admin" element={roleLayout('admin')}>
        <Route index element={<RoleHome />} />
        <Route path="buildings" element={<Buildings />} />
        <Route path="people" element={<AdminPeople />} />
        <Route path="finance" element={<Finance />} />
        <Route path="money" element={<MyMoney />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
