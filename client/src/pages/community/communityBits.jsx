const COLOURS = {
  Open: 'bg-danger-soft text-danger',
  'Manager replied': 'bg-warning-soft text-warning',
  'Added to next meeting': 'bg-muted text-ink-2',
  Resolved: 'bg-success-soft text-success',
};

export function ComplaintStatus({ status }) {
  return <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${COLOURS[status]}`}>{status}</span>;
}

// what a "date and time" field typed in Dhaka means; undefined when it is empty
export function fromDhaka(value) {
  return value ? new Date(`${value}:00+06:00`).toISOString() : undefined;
}

// a saved time as that field shows it, in Dhaka
export function toDhaka(value) {
  return new Date(new Date(value).getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

// "17 Dec 2026, 6:00 pm" in Dhaka
export function dhakaTime(value) {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka',
  });
}
