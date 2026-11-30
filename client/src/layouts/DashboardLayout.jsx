import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';

// The menu each role sees. When you build a page, add its link here.
const NAV_LINKS = {
  resident: [
    { to: '/resident', label: 'Home' },
    { to: '/resident/requests', label: 'My Requests' },
    { to: '/resident/requests/new', label: 'New Request' },
  ],
  manager: [
    { to: '/manager', label: 'Home' },
    // Member-2: work orders, schedule   Member-3: assets, inventory   Member-4: vendors, analytics
  ],
  technician: [
    { to: '/technician', label: 'Home' },
    // Member-2: { to: '/technician/jobs', label: 'My Jobs' },
  ],
  admin: [
    { to: '/admin', label: 'Home' },
    // Common: properties, units, users
  ],
};

const linkClass = ({ isActive }) =>
  `block rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-primary-soft text-primary' : 'text-ink-2 hover:bg-page'
  }`;

// Navbar + page area. Pages render where <Outlet /> is.
export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const links = NAV_LINKS[user.role] || [];

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-8">
            <span className="text-lg font-bold text-primary">FixFlow</span>
            <nav className="hidden items-center gap-1 md:flex">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} end className={linkClass}>
                  {l.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden items-center gap-4 md:flex">
            <div className="text-right">
              <p className="text-sm font-semibold leading-tight">{user.name}</p>
              <p className="text-xs capitalize text-muted-foreground">{user.role}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              Log out
            </Button>
          </div>

          {/* Phone: menu button */}
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X /> : <Menu />}
          </Button>
        </div>

        {/* Phone: dropdown menu */}
        {menuOpen && (
          <div className="space-y-1 border-t border-line px-4 py-3 md:hidden">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end className={linkClass} onClick={() => setMenuOpen(false)}>
                {l.label}
              </NavLink>
            ))}
            <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
              <div>
                <p className="text-sm font-semibold">{user.name}</p>
                <p className="text-xs capitalize text-muted-foreground">{user.role}</p>
              </div>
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
