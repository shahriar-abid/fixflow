// small coloured pill; colour is one of the values in constants/statusColours.js
export default function Badge({ colour = 'bg-muted text-ink-2', children }) {
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${colour}`}>
      {children}
    </span>
  );
}
