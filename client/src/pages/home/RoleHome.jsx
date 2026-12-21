import { useEffect, useState } from 'react';

import { useAuth } from '../../context/AuthContext';
import { getHome } from '../../api/home';
import EmptyState from '../../components/EmptyState';
import Loader from '../../components/Loader';
import AdminHome from './AdminHome';
import ManagerHome from './ManagerHome';
import OwnerHome from './OwnerHome';
import ResidentHome from './ResidentHome';
import TechnicianHome from './TechnicianHome';
import VendorHome from './VendorHome';

const HOMES = {
  resident: ResidentHome,
  owner: OwnerHome,
  manager: ManagerHome,
  vendor: VendorHome,
  technician: TechnicianHome,
  admin: AdminHome,
};

// the first page after login: a greeting, then what this role acts on
export default function RoleHome() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getHome()
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message));
  }, []);

  const Home = HOMES[user.role];
  // these accounts are companies, so they keep their full name
  const isCompany = user.role === 'admin' || user.role === 'vendor';

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-primary px-6 py-8 text-white sm:px-10 sm:py-10">
        <p className="capitalize text-white/90">{user.role}</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-5xl">Welcome back, {isCompany ? user.name : user.name.split(' ')[0]}</h1>
      </div>

      {error && <EmptyState title="Could not load your home page" text={error} />}
      {!error && !data && <Loader />}
      {data && <Home data={data} />}
    </div>
  );
}
