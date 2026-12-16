// Member-4: turns the analytics data into a CSV file that Excel or Google Sheets can open

// one cell: quotes around it if it has a comma, quote or new line
function cell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function line(...values) {
  return values.map(cell).join(',');
}

// data: the answer of GET /api/analytics. rangeText: e.g. "1 Oct 2026 to 15 Dec 2026"
export function analyticsToCsv(data, rangeText) {
  const { totals, byCategory, technicians, recurring, spending } = data;
  const rows = [];

  rows.push(line('FixFlow analytics'));
  rows.push(line('Period', rangeText));
  rows.push('');

  rows.push(line('Summary'));
  rows.push(line('Requests', totals.requests));
  rows.push(line('Open', totals.open));
  rows.push(line('Completed', totals.completed));
  rows.push(line('Average days to complete', totals.avgDaysToComplete ?? ''));
  rows.push('');

  rows.push(line('Requests by category'));
  rows.push(line('Category', 'Requests'));
  for (const row of byCategory) rows.push(line(row.category, row.count));
  rows.push('');

  rows.push(line('Technician workload and ratings'));
  rows.push(line('Technician', 'Vendor', 'Open jobs', 'Completed', 'Average rating', 'Ratings'));
  for (const row of technicians) {
    rows.push(line(row.name, row.vendor, row.open, row.completed, row.rating ?? '', row.ratingCount));
  }
  rows.push('');

  rows.push(line('Recurring faults'));
  rows.push(line('Place', 'Category', 'Times', 'Requests'));
  for (const row of recurring) rows.push(line(row.place, row.category, row.count, row.codes.join(' ')));
  rows.push('');

  rows.push(line('Spending from the building fund (taka)'));
  rows.push(line('Month', 'Vendors', 'Other spending', 'Total'));
  for (const row of spending) rows.push(line(row.month, row.vendors, row.other, row.total));

  return rows.join('\n');
}

// makes the browser download the text as a file
export function downloadCsv(text, fileName) {
  // ﻿ tells Excel the file is UTF-8, so names show correctly
  const blob = new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
