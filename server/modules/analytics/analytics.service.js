// Member-4: the manager's analytics dashboard.
// It only reads data (everyone's requests and the building fund) and counts it.
// The data is small (one building), so plain loops are enough and easy to follow.
const { REQUEST_STATUS: S } = require('../../shared/constants');
const Request = require('../requests/request.model');
const FundEntry = require('../costs/fundEntry.model');

const DAY_MS = 24 * 60 * 60 * 1000;
// rejected and cancelled requests were never real repairs, so they are not counted
const NOT_COUNTED = [S.REJECTED, S.CANCELLED];
// a fault that comes back within this many days counts as recurring
const RECURRING_DAYS = 180;
// spending chart: this month and the 5 before it
const MONTHS = 6;

// average of a list of numbers, 1 decimal place; null for an empty list
function average(numbers) {
  if (numbers.length === 0) return null;
  let total = 0;
  for (const n of numbers) total += n;
  return Math.round((total / numbers.length) * 10) / 10;
}

// "2026-12" for a date, in Dhaka time wherever the server runs
function monthKey(date) {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit' }).slice(0, 7);
}

// "Dec 2026"
function monthLabel(date) {
  return date.toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka', month: 'short', year: 'numeric' });
}

// what the place of a repair is called: the asset if it is linked, else the flat or the common area
function placeOf(request) {
  if (request.asset) return `${request.asset.code} ${request.asset.name}`;
  if (request.scope === 'common') return `Common area: ${request.area}`;
  return `Flat ${request.flat ? request.flat.no : '?'}`;
}

function countByCategory(requests) {
  const counts = {};
  for (const request of requests) {
    counts[request.category] = (counts[request.category] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}

// days from reporting to completion, for every completed repair
function daysToComplete(requests) {
  const days = [];
  for (const request of requests) {
    if (request.completedAt) days.push((request.completedAt - request.createdAt) / DAY_MS);
  }
  return average(days);
}

// per technician: open jobs, finished jobs and the residents' rating
function technicianStats(requests) {
  const byId = {};
  for (const request of requests) {
    if (!request.technician) continue;
    const id = request.technician._id.toString();
    if (!byId[id]) {
      byId[id] = { name: request.technician.name, vendor: request.vendor ? request.vendor.name : '', open: 0, completed: 0, stars: [] };
    }
    const row = byId[id];
    if (request.status === S.COMPLETED) row.completed += 1;
    else row.open += 1;
    if (request.rating && request.rating.stars) row.stars.push(request.rating.stars);
  }

  return Object.values(byId)
    .map((row) => ({
      name: row.name,
      vendor: row.vendor,
      open: row.open,
      completed: row.completed,
      rating: average(row.stars),
      ratingCount: row.stars.length,
    }))
    .sort((a, b) => b.open + b.completed - (a.open + a.completed));
}

// the same kind of problem in the same place, two or more times in the last 180 days
function recurringFaults(requests) {
  const since = new Date(Date.now() - RECURRING_DAYS * DAY_MS);
  const groups = {};
  for (const request of requests) {
    if (request.createdAt < since) continue;
    const place = placeOf(request);
    const key = `${place}|${request.category}`;
    if (!groups[key]) groups[key] = { place, category: request.category, codes: [], last: request.createdAt };
    groups[key].codes.push(request.code);
    if (request.createdAt > groups[key].last) groups[key].last = request.createdAt;
  }

  return Object.values(groups)
    .filter((group) => group.codes.length >= 2)
    .map((group) => ({ ...group, count: group.codes.length }))
    .sort((a, b) => b.count - a.count || b.last - a.last);
}

// money out of the building fund per month: vendor payments and other spending
async function spendingByMonth(buildingId) {
  // the first day of the oldest month on the chart
  const start = new Date();
  start.setMonth(start.getMonth() - (MONTHS - 1), 1);
  start.setHours(0, 0, 0, 0);

  const months = [];
  const byKey = {};
  for (let i = 0; i < MONTHS; i += 1) {
    const date = new Date(start);
    date.setMonth(start.getMonth() + i);
    const row = { month: monthLabel(date), vendors: 0, other: 0, total: 0 };
    months.push(row);
    byKey[monthKey(date)] = row;
  }

  // amounts below 0 are money going out
  const entries = await FundEntry.find({ building: buildingId, amount: { $lt: 0 }, at: { $gte: start } });
  for (const entry of entries) {
    const row = byKey[monthKey(entry.at)];
    if (!row) continue;
    const spent = -entry.amount;
    if (entry.kind === 'vendorPayment' || entry.kind === 'visitFee') row.vendors += spent;
    else row.other += spent;
    row.total += spent;
  }
  return months;
}

async function getDashboard(manager) {
  const all = await Request.find({ building: manager.building })
    .select('code category status scope area flat asset technician vendor rating createdAt completedAt')
    .populate('flat', 'no')
    .populate('asset', 'code name')
    .populate('technician', 'name')
    .populate('vendor', 'name');

  const requests = all.filter((request) => !NOT_COUNTED.includes(request.status));
  const completed = requests.filter((request) => request.status === S.COMPLETED);

  return {
    totals: {
      requests: requests.length,
      open: requests.length - completed.length,
      completed: completed.length,
      avgDaysToComplete: daysToComplete(completed),
    },
    byCategory: countByCategory(requests),
    technicians: technicianStats(requests),
    recurring: recurringFaults(requests),
    spending: await spendingByMonth(manager.building),
  };
}

module.exports = { getDashboard };
