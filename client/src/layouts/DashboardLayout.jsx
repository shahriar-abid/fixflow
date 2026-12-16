import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import NotificationBell from '../components/NotificationBell';

// menu links per role
const NAV_LINKS = {

  resident: [
    { to: '/resident', label: 'Home' },
    { to: '/resident/requests', label: 'My Requests' },
    { to: '/resident/requests/new', label: 'New Request' },
    { to: '/resident/issues', label: 'Building issues' },
    { to: '/maintenance-posts', label: 'Posts' },
    // Member-4
    { to: '/resident/quotes', label: 'Quotes' },
    { to: '/resident/costs', label: 'Costs' },
    { to: '/profile', label: 'Profile' },
  ],
  admin: [
    { to: '/admin', label: 'Home' },
    { to: '/profile', label: 'Profile' },
  ],
manager: [
    { to: '/manager', label: 'Home' },
    // Member-2
    { to: '/manager/requests', label: 'Requests' },
    // Member-3
    { to: '/manager/assets', label: 'Assets' },
    { to: '/manager/weather', label: 'Weather' },
    { to: '/maintenance-posts', label: 'Posts' },
    { to: '/manager/parts', label: 'Parts' },
    // Member-4
    { to: '/manager/vendors', label: 'Vendors' },
    { to: '/manager/quotes', label: 'Quotes' },
    { to: '/manager/costs', label: 'Costs' },
    { to: '/manager/fund', label: 'Fund' },
    { to: '/manager/analytics', label: 'Analytics' },
    { to: '/profile', label: 'Profile' },
  ],
  owner: [
    { to: '/owner', label: 'Home' },
    { to: '/maintenance-posts', label: 'Posts' },
    // Member-4
    { to: '/owner/costs', label: 'Costs' },
    { to: '/profile', label: 'Profile' },
  ],
vendor: [
    { to: '/vendor', label: 'Home' },
    // Member-4
    { to: '/vendor/technicians', label: 'Technicians' },
    { to: '/vendor/quotes', label: 'Quotes' },
    { to: '/vendor/costs', label: 'Costs' },
    // Member-2
    { to: '/vendor/jobs', label: 'Jobs' },
    { to: '/profile', label: 'Profile' },
  ],
technician: [
    { to: '/technician', label: 'Home' },
    { to: '/technician/daily-task', label: 'My schedule' },
    // Member-4
    { to: '/technician/jobs', label: 'Jobs to quote' },
    { to: '/technician/quotes', label: 'Quotes' },
    { to: '/technician/costs', label: 'Costs' },
    { to: '/profile', label: 'Profile' },
  ],
};

const linkClass = ({ isActive }) =>
  `block rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-primary-soft text-primary' : 'text-ink-2 hover:bg-page'
  }`;

// navbar on top, the current page renders in <Outlet />
export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const links = NAV_LINKS[user.role] || [];
  const wideMenu = ['manager', 'resident', 'technician'].includes(user.role);
  const desktop = user.role === 'manager' ? 'xl:flex' : wideMenu ? 'lg:flex' : 'md:flex';
  const mobile = user.role === 'manager' ? 'xl:hidden' : wideMenu ? 'lg:hidden' : 'md:hidden';

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2 sm:gap-8">
            <span className="text-lg font-bold text-primary">FixFlow</span>
            {user.role === 'manager' && (
              <div className="xl:hidden">
                <NavLink to="/manager/parts" className={linkClass} onClick={() => setMenuOpen(false)}>
                  Parts
                </NavLink>
              </div>
            )}
            <nav className={`hidden items-center gap-1 ${desktop}`}>
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} end className={linkClass}>
                  {l.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell />

            <div className={`hidden items-center gap-4 ${desktop}`}>
              <NavLink to="/profile" className="text-right hover:underline">
                <p className="text-sm font-semibold leading-tight">{user.name}</p>
                <p className="text-xs capitalize text-ink-3">{user.role}</p>
              </NavLink>
              <Button variant="secondary" size="sm" onClick={handleLogout}>
                Log out
              </Button>
            </div>

            {/* phone: menu button */}
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setMenuOpen(!menuOpen)}
              className={mobile}
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>
          </div>
        </div>

        {/* phone: dropdown menu */}
        {menuOpen && (
          <div className={`space-y-1 border-t border-line px-4 py-3 ${mobile}`}>
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end className={linkClass} onClick={() => setMenuOpen(false)}>
                {l.label}
              </NavLink>
            ))}
            <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
              <NavLink to="/profile" onClick={() => setMenuOpen(false)}>
                <p className="text-sm font-semibold">{user.name}</p>
                <p className="text-xs capitalize text-ink-3">{user.role}</p>
              </NavLink>
              <Button variant="secondary" size="sm" onClick={handleLogout}>
                Log out
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
