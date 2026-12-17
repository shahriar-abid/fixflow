import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { NAV_ICONS, NAV_LINKS } from '../layouts/DashboardLayout';

// one line under each shortcut; a label that is not here shows none
const HINTS = {
  'My Requests': 'Track everything you reported',
  'New Request': 'Report a problem in your flat or building',
  'Building issues': 'Common-area problems near you',
  Requests: 'Review and send jobs to vendors',
  'Move-in check': 'The condition of your flat when you moved in',
  Buildings: 'Add buildings and choose their managers',
  People: 'Manager, owner and resident accounts',
  Flats: 'Who lives in each flat and who owns it',
  'My flats': 'The flats you own and who lives there',
  'My money': 'Bills to pay, your wallet and rent collected',
  Finance: 'How each building and the company are doing',
  Assets: 'Lifts, pumps and appliances',
  Weather: 'Forecast alerts and inspections',
  Posts: 'Notices, discussions and polls',
  Community: 'Complaints, meetings and the committee',
  Parts: 'Spare parts and stock levels',
  Vendors: 'Repair companies and ratings',
  Quotes: 'Prices waiting for an answer',
  Costs: 'Estimated and actual cost of each job',
  Fund: 'Building money, monthly bills and withdrawals',
  Analytics: 'Repairs and spending in charts',
  Technicians: 'Your team and their skills',
  Jobs: 'Jobs sent by building managers',
  'My schedule': 'Your visits and inspections',
  'Jobs to quote': 'Inspections waiting for a price',
  Profile: 'Your details and password',
};

// the same home page for every role: a greeting and a shortcut to each menu page
export default function RoleHome() {
  const { user } = useAuth();

  // skip "Home", we are already on it
  const shortcuts = (NAV_LINKS[user.role] || []).filter((link) => link.label !== 'Home');
  const firstName = user.name.split(' ')[0];

  return (
    <div>
      <div className="rounded-xl bg-ink px-6 py-10 text-white sm:px-10 sm:py-14">
        <p className="text-white/60 capitalize">{user.role}</p>
        <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Welcome back, {firstName}</h1>
        <p className="mt-3 max-w-xl text-lg text-white/70">Everything about your building's repairs, in one place.</p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shortcuts.map((link) => {
          const Icon = NAV_ICONS[link.label];
          return (
            <Link key={link.to} to={link.to} className="group flex flex-col rounded-xl bg-surface p-6 transition-colors hover:bg-white/60">
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-page">
                  {Icon && <Icon className="size-5" />}
                </span>
                <ArrowUpRight className="size-5 text-ink-3 group-hover:text-ink" />
              </div>
              <p className="mt-6 text-xl font-semibold">{link.label}</p>
              {HINTS[link.label] && <p className="mt-1 text-ink-3">{HINTS[link.label]}</p>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
