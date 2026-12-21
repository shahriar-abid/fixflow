export function TechnicianHeader({ icon: Icon, title, subtitle, children }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-blue-950 bg-linear-to-br from-[#132c59] via-[#1b469c] to-blue-600 p-5 text-white shadow-md sm:px-7 sm:py-6">
      <div className="flex min-w-0 items-center gap-4">
        <span className="hidden size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 sm:flex">
          <Icon className="size-7" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight wrap-anywhere sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-blue-100">{subtitle}</p>
        </div>
      </div>
      {children}
    </header>
  );
}

export function SectionTitle({ icon: Icon, tone = 'bg-primary-soft text-primary', children }) {
  return (
    <h2 className="flex items-center gap-2.5 font-semibold">
      <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
      {children}
    </h2>
  );
}
