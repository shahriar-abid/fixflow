import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Briefcase, Building2, CalendarDays, ChartColumn, ClipboardCheck, ClipboardList, CloudSun, Cog, DoorOpen, FileText, Hammer, House,
  LogOut, Menu, MessageSquare, Package, Receipt, SquarePlus, Truck, User, Users, Wallet, Wrench, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { runMaintenanceCheck } from '../api/assets';
import Button from '../components/Button';
import NotificationBell from '../components/NotificationBell';

// menu links per role, also used for the shortcuts on the home page
export const NAV_LINKS = {

  resident: [
    { to: '/resident', label: 'Home' },
    { to: '/resident/requests', label: 'My Requests' },
    { to: '/resident/requests/new', label: 'New Request' },
    { to: '/resident/issues', label: 'Building issues' },
    { to: '/resident/move-in', label: 'Move-in check' },
    { to: '/resident/money', label: 'My money' },
    { to: '/maintenance-posts', label: 'Posts' },
    { to: '/community', label: 'Community' },
    // Member-4
    { to: '/resident/quotes', label: 'Quotes' },
    { to: '/resident/costs', label: 'Costs' },
    { to: '/profile', label: 'Profile' },
  ],
  admin: [
    { to: '/admin', label: 'Home' },
    { to: '/admin/buildings', label: 'Buildings' },
    { to: '/admin/people', label: 'People' },
    { to: '/admin/finance', label: 'Finance' },
    { to: '/admin/money', label: 'My money' },
    { to: '/profile', label: 'Profile' },
  ],
manager: [
    { to: '/manager', label: 'Home' },
    // Member-2
    { to: '/manager/requests', label: 'Requests' },
    // Member-3
    { to: '/manager/flats', label: 'Flats' },
    { to: '/manager/assets', label: 'Assets' },
    { to: '/manager/weather', label: 'Weather' },
    { to: '/maintenance-posts', label: 'Posts' },
    { to: '/community', label: 'Community' },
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
    { to: '/owner/flats', label: 'My flats' },
    { to: '/owner/money', label: 'My money' },
    { to: '/maintenance-posts', label: 'Posts' },
    { to: '/community', label: 'Community' },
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
  `flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-[15px] font-semibold transition-colors ${
    isActive ? 'bg-ink text-white' : 'text-ink-2 hover:bg-muted hover:text-ink'
  }`;

// smaller links without icons, for the roles with a long menu
const compactLinkClass = ({ isActive }) =>
  `whitespace-nowrap rounded-full px-2.5 py-2 text-sm font-semibold transition-colors ${
    isActive ? 'bg-ink text-white' : 'text-ink-2 hover:bg-muted hover:text-ink'
  }`;

// A floating rounded bar on top, the current page renders in <Outlet />.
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
  // residents and managers have many links, so theirs are smaller
  const longMenu = links.length > 7;
  // the manager's bar is wider: it also holds the maintenance button
  const barWidth = manager ? 'max-w-[1440px]' : 'max-w-6xl';

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 px-4 pt-4">
        <div className={`mx-auto flex h-16 items-center justify-between gap-2 rounded-full border border-line bg-white/90 pl-5 pr-2 shadow-sm backdrop-blur ${barWidth}`}>
          <div className="flex items-center gap-2">
            <Logo />
            {manager && (
              <div className="hidden sm:block xl:hidden">
                <NavLink to="/manager/parts" className={compactLinkClass} onClick={() => setMenuOpen(false)}>
                  Parts
                </NavLink>
              </div>
            )}
          </div>

          <nav className="hidden items-center xl:flex">
            {links.filter((link) => link.to !== '/profile').map((link) => (
              <MenuLink key={link.to} link={link} className={longMenu ? compactLinkClass : linkClass} showIcon={!longMenu} />
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1">
            {manager && (
              <Button size="sm" loading={checking} onClick={handleCheck}
                aria-label="Run Maintenance Check" title="Run Maintenance Check" className="whitespace-nowrap">
                {checking ? 'Checking...' : (
                  <>
                    <span className="hidden sm:inline xl:hidden">Run Maintenance Check</span>
                    <span className="sm:hidden xl:inline">Run Check</span>
                  </>
                )}
              </Button>
            )}
            <NotificationBell />
            <NavLink to="/profile" aria-label={`Profile for ${user.name}`} title={user.name} className="hidden rounded-full p-1.5 hover:bg-muted xl:block">
              <Avatar name={user.name} />
            </NavLink>
            <div className="hidden xl:block">
              <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Log out" title="Log out">
                <LogOut className="size-[18px]" />
              </Button>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setMenuOpen(!menuOpen)} className="xl:hidden" aria-label="Toggle menu">
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>
          </div>
        </div>

        {manager && notice && (
          <div role="status" className={`mx-auto mt-2 flex items-center justify-center gap-3 rounded-3xl border border-line bg-surface px-4 py-1 text-sm shadow-sm ${barWidth}`}>
            <span>{notice}</span>
            <Button variant="ghost" size="icon" aria-label="Dismiss message" onClick={() => setNotice('')}>
              <X className="size-4" />
            </Button>
          </div>
        )}

        {/* phone and tablet: the menu opens as a card under the bar */}
        {menuOpen && (
          <div className={`mx-auto mt-2 max-h-[75dvh] space-y-1 overflow-y-auto rounded-3xl border border-line bg-surface p-3 shadow-lg xl:hidden ${barWidth}`}>
            {links.map((link) => (
              <MenuLink key={link.to} link={link} className={linkClass} showIcon onClick={() => setMenuOpen(false)} />
            ))}
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-line px-2 pt-3">
              <NavLink to="/profile" className="flex min-w-0 items-center gap-2.5" onClick={() => setMenuOpen(false)}>
                <Avatar name={user.name} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{user.name}</span>
                  <span className="block text-xs capitalize text-ink-3">{user.role}</span>
                </span>
              </NavLink>
              <Button variant="secondary" size="sm" className="shrink-0 whitespace-nowrap" onClick={handleLogout}>
                <LogOut className="size-4" /> Log out
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Outlet context={{ requestVersion }} />
      </main>
    </div>
  );
}

// an icon for each menu label; a label not listed gets no icon
export const NAV_ICONS = {
  Home: House,
  'My Requests': ClipboardList,
  'New Request': SquarePlus,
  'Building issues': Building2,
  Requests: ClipboardList,
  'Move-in check': ClipboardCheck,
  Buildings: Building2,
  People: Users,
  Flats: DoorOpen,
  'My flats': DoorOpen,
  'My money': Wallet,
  Finance: ChartColumn,
  Assets: Package,
  Weather: CloudSun,
  Posts: MessageSquare,
  Community: Users,
  Parts: Cog,
  Vendors: Truck,
  Quotes: FileText,
  Costs: Receipt,
  Fund: Wallet,
  Analytics: ChartColumn,
  Technicians: Users,
  Jobs: Briefcase,
  'My schedule': CalendarDays,
  'Jobs to quote': Hammer,
  Profile: User,
};

// black square with a wrench, then the name
export function Logo({ light = false }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`flex size-8 items-center justify-center rounded-[10px] ${light ? 'bg-white text-ink' : 'bg-ink text-white'}`}>
        <Wrench className="size-4" />
      </span>
      <span className="text-xl font-bold">FixFlow</span>
    </span>
  );
}

// round badge with the first letter of the name
function Avatar({ name }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

// one menu link, with its icon when there is room for it
function MenuLink({ link, className, showIcon, onClick }) {
  const Icon = NAV_ICONS[link.label];
  return (
    <NavLink to={link.to} end className={className} onClick={onClick}>
      {showIcon && Icon && <Icon className="size-[18px] shrink-0" />}
      {link.label}
    </NavLink>
  );
}
