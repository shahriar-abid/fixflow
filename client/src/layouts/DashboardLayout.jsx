import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { runMaintenanceCheck } from '../api/assets';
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
  `block whitespace-nowrap rounded-lg px-2 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
    isActive ? 'bg-primary-soft text-primary' : 'text-ink-2 hover:bg-page'
  }`;

// The request list refreshes when a maintenance check creates requests.
export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState('');
  const [requestVersion, setRequestVersion] = useState(0);
  const manager = user.role === 'manager';

  async function handleCheck() {
    setChecking(true);
    setNotice('');
    try {
      const { data: { created, email } } = await runMaintenanceCheck();
      if (created) setRequestVersion((value) => value + 1);
      const messages = {
        sent: 'Resend accepted the report for delivery.',
        empty: 'No alerts found. No email sent.',
        disabled: 'Email is disabled. Configure RESEND_API_KEY on the server.',
        failed: 'Could not send the report. Check the email log.',
      };
      setNotice(`${created} new request${created === 1 ? '' : 's'} created. ${messages[email]}`);
    } catch (err) {
      setNotice(err.message || 'Maintenance check failed.');
    } finally {
      setChecking(false);
    }
  }

  const links = NAV_LINKS[user.role] || [];
  // Leave room for the account controls and the manager's maintenance button.
  const wideMenu = links.length > 5;
  const desktop = manager ? 'xl:flex' : wideMenu ? 'lg:flex' : 'md:flex';
  const mobile = manager ? 'xl:hidden' : wideMenu ? 'lg:hidden' : 'md:hidden';

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className={`mx-auto flex min-h-16 items-center justify-between gap-3 px-4 py-3 ${manager ? "max-w-[1440px]" : "max-w-6xl"}`}>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="text-lg font-bold text-primary">FixFlow</span>
            {manager && (
              <div className="hidden sm:block xl:hidden">
                <NavLink to="/manager/parts" className={linkClass} onClick={() => setMenuOpen(false)}>
                  Parts
                </NavLink>
              </div>
            )}
            <nav className={`hidden items-center gap-1 ${desktop}`}>
              {links.filter(l => l.to !== '/profile').map((l) => (
                <NavLink key={l.to} to={l.to} end className={linkClass}>
                  {l.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            {manager && (
              <Button loading={checking} onClick={handleCheck}
                aria-label="Run Maintenance Check" title="Run Maintenance Check" className="whitespace-nowrap">
                {checking ? 'Checking...' : (
                  <>
                    <span className="hidden sm:inline xl:hidden 2xl:inline">Run Maintenance Check</span>
                    <span className="sm:hidden xl:inline 2xl:hidden">Run Check</span>
                  </>
                )}
              </Button>
            )}
            <NotificationBell />

            <div className={`hidden items-center gap-3 border-l border-line pl-3 ${desktop}`}>
              <NavLink to="/profile" aria-label={`Profile for ${user.name}`} title={user.name} className="max-w-36 text-right hover:text-primary">
                <p className="truncate text-sm font-semibold leading-tight">{user.name}</p>
                <p className="text-xs capitalize text-ink-3">{user.role}</p>
              </NavLink>
              <Button variant="secondary" className="shrink-0 whitespace-nowrap" onClick={handleLogout}>
                <LogOut className="size-4" /> Log out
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

        {manager && notice && (
          <div role="status" className="flex items-center justify-center gap-3 border-t border-line bg-primary-soft px-4 py-2 text-sm">
            <span>{notice}</span>
            <Button variant="ghost" size="icon" aria-label="Dismiss message" onClick={() => setNotice('')}>
              <X className="size-4" />
            </Button>
          </div>
        )}

        {/* phone: dropdown menu */}
        {menuOpen && (
          <div className={`max-h-[75dvh] space-y-1 overflow-y-auto border-t border-line px-4 py-3 ${mobile}`}>
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end className={linkClass} onClick={() => setMenuOpen(false)}>
                {l.label}
              </NavLink>
            ))}
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-3">
              <NavLink to="/profile" className="min-w-0 truncate" onClick={() => setMenuOpen(false)}>
                <p className="text-sm font-semibold">{user.name}</p>
                <p className="text-xs capitalize text-ink-3">{user.role}</p>
              </NavLink>
              <Button variant="secondary" className="shrink-0 whitespace-nowrap" onClick={handleLogout}>
                <LogOut className="size-4" /> Log out
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet context={{ requestVersion }} />
      </main>
    </div>
  );
}
