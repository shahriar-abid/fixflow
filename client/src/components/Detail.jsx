// one "label: value" pair inside a <dl> list of details
export default function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-ink-3">{label}</dt>
      <dd className="mt-1 font-medium">{children}</dd>
    </div>
  );
}
