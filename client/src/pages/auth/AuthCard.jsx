import { COMPANY_NAME } from '../../constants';
import { Logo } from '../../layouts/DashboardLayout';

// the three steps every request goes through, shown beside the form
const STEPS = [
  { title: 'Report', text: 'Pick your flat or a common area, add a note and photos.' },
  { title: 'Track', text: 'See every status change and talk to the manager and vendor.' },
  { title: 'Confirm', text: 'Check the repair and close it, or reopen it if it is not fixed.' },
];

// login page: form on the left, a short intro on the right (wide screens only)
export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Logo />

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-4xl font-bold">{title}</h1>
          {subtitle && <p className="mt-3 text-lg text-ink-3">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>

        <p className="text-xs text-ink-3">{COMPANY_NAME}</p>
      </div>

      <div className="hidden p-4 lg:block">
        <div className="flex h-full flex-col justify-center rounded-[32px] bg-page px-12 xl:px-16">
          <h2 className="max-w-lg text-[44px] font-bold leading-[48px]">Property maintenance, from report to repair.</h2>
          <p className="mt-5 max-w-md text-xl text-ink-3">
            Residents, managers, vendors and technicians work on the same request.
          </p>

          <ol className="mt-10 max-w-md space-y-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4 rounded-xl bg-surface p-6">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">
                  {index + 1}
                </span>
                <div>
                  <p className="text-lg font-semibold">{step.title}</p>
                  <p className="mt-1 text-ink-3">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
