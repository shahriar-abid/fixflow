// a small heading with an icon, used on the technician's pages
export function SectionTitle({ icon: Icon, children }) {
  return (
    <h2 className="flex items-center gap-3 font-semibold">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-ink-2"><Icon className="size-5" /></span>
      {children}
    </h2>
  );
}
