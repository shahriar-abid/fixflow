// Date helpers so every page shows dates the same way.
// 'en-GB' puts the day first: 09 Nov 2026

// "09 Nov 2026"
export function formatDate(value) {
  return new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// "09 Nov 2026, 10:14 am"
export function formatDateTime(value) {
  return new Date(value).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}
