// a row of pill buttons where one is picked, like a segmented switch
// tabs: [{ value, label }]
export default function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-6 inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-muted p-1">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          onClick={() => onChange(tab.value)}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
            value === tab.value ? 'bg-surface text-primary shadow-sm' : 'text-ink-3 hover:text-ink'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
