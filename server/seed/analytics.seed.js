// Member-4: older finished repairs from the last 5 months, so the analytics
// dashboard has a history to show. Each one has its accepted quote, the
// resident's rating and the vendor payment from the building fund.
// They use the unused codes FX-1027 to FX-1038 and QT-0015 to QT-0026.
const Request = require('../modules/requests/request.model');
const Quote = require('../modules/quotes/quote.model');
const FundEntry = require('../modules/costs/fundEntry.model');
const { REQUEST_STATUS: S } = require('../shared/constants');

const DAY_MS = 24 * 60 * 60 * 1000;

// a date some days before today at a given hour
function ago(days, hour) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

// people are keys of data.users, flat a key of data.flats, asset a key of data.assets
// daysAgo: when it was reported. took: days until the resident confirmed it.
// amount: the accepted quote, paid to the vendor from the fund
const jobs = [
  { code: 'FX-1027', by: 'rahim', flat: '5B', asset: 'AST-0012', category: 'HVAC', priority: 'High', title: 'Bedroom AC leaking water', description: 'Water drips from the indoor unit onto the bed.', vendor: 'coolair', technician: 'karim', daysAgo: 150, took: 4, stars: 4, comment: 'Fixed, but took a while to come.', amount: 3500, diagnosis: 'Drain pipe blocked, indoor unit tray cleaned.' },
  { code: 'FX-1028', by: 'sabbir', area: 'Lift', asset: 'AST-0001', category: 'Lift', priority: 'Emergency', title: 'Lift 1 door does not close', description: 'The lift door keeps opening again, the lift will not move.', vendor: 'lifttech', technician: 'imran', daysAgo: 140, took: 2, stars: 5, comment: 'Very quick response.', amount: 12000, diagnosis: 'Door sensor dirty and its cable loose.' },
  { code: 'FX-1029', by: 'hasan', flat: '4A', category: 'Plumbing', priority: 'Medium', title: 'Bathroom tap dripping', description: 'The hot water tap drips all the time.', vendor: 'pipefix', technician: 'rana', daysAgo: 128, took: 3, stars: 5, comment: '', amount: 900, diagnosis: 'Worn washer, replaced.' },
  { code: 'FX-1030', by: 'tania', flat: '6B', category: 'Electrical', priority: 'Medium', title: 'Living room fan making noise', description: 'The ceiling fan makes a clicking sound at high speed.', vendor: 'volt', technician: 'sohel', daysAgo: 115, took: 5, stars: 3, comment: 'Fan still a bit noisy.', amount: 1100, diagnosis: 'Bearing worn, capacitor weak.' },
  { code: 'FX-1031', by: 'sabbir', flat: '3A', category: 'Plumbing', priority: 'High', title: 'Kitchen pipe leaking', description: 'Water leaks from the pipe under the kitchen sink.', vendor: 'pipefix', technician: 'rana', daysAgo: 100, took: 2, stars: 4, comment: '', amount: 2200, diagnosis: 'Cracked joint, pipe section replaced.' },
  { code: 'FX-1032', by: 'mitu', area: 'Water tank', asset: 'AST-0003', category: 'Plumbing', priority: 'Medium', title: 'Roof water tank overflowing', description: 'Water overflows from the roof tank every morning.', vendor: 'pipefix', technician: 'rana', daysAgo: 90, took: 3, stars: 4, comment: '', amount: 1800, diagnosis: 'Float switch of the pump stuck.' },
  { code: 'FX-1033', by: 'rahim', flat: '5B', asset: 'AST-0012', category: 'HVAC', priority: 'Medium', title: 'Bedroom AC not cooling well', description: 'The AC runs all night but the room stays warm.', vendor: 'coolair', technician: 'jamal', daysAgo: 75, took: 6, stars: 2, comment: 'Same problem came back.', amount: 2800, diagnosis: 'Gas low, refilled.' },
  { code: 'FX-1034', by: 'hasan', area: 'Generator', asset: 'AST-0002', category: 'Electrical', priority: 'High', title: 'Generator does not start', description: 'During load-shedding the generator did not start.', vendor: 'volt', technician: 'sohel', daysAgo: 62, took: 3, stars: 4, comment: '', amount: 4500, diagnosis: 'Battery dead, replaced.' },
  { code: 'FX-1035', by: 'tania', flat: '6B', category: 'Appliance', priority: 'Low', title: 'Fridge door seal loose', description: 'The fridge door does not close tightly.', vendor: 'coolair', technician: 'jamal', daysAgo: 48, took: 4, stars: 5, comment: 'Good work.', amount: 1500, diagnosis: 'Door gasket replaced.' },
  { code: 'FX-1036', by: 'sabbir', area: 'Lift', asset: 'AST-0001', category: 'Lift', priority: 'High', title: 'Lift 1 makes a grinding sound', description: 'Loud grinding sound when the lift starts and stops.', vendor: 'lifttech', technician: 'imran', daysAgo: 35, took: 3, stars: 3, comment: 'Fixed, but the lift was off for 3 days.', amount: 9500, diagnosis: 'Guide rails dry, rollers worn.' },
  { code: 'FX-1037', by: 'rahim', flat: '5B', category: 'Plumbing', priority: 'Medium', title: 'Bathroom basin draining slowly', description: 'Water stays in the basin for minutes.', vendor: 'pipefix', technician: 'rana', daysAgo: 25, took: 2, stars: 4, comment: '', amount: 800, diagnosis: 'Hair and soap in the trap, cleaned.' },
  { code: 'FX-1038', by: 'mitu', flat: '9B', category: 'Electrical', priority: 'Low', title: 'Balcony light not working', description: 'The balcony light does not turn on.', vendor: 'volt', technician: 'sohel', daysAgo: 18, took: 1, stars: 5, comment: 'Quick and clean.', amount: 600, diagnosis: 'Holder burnt, replaced.' },
];

// other building spending in the past months: [name, details, amount, days ago]
const pastSpending = [
  ['Guard salary', 'Two guards', 18000, 140],
  ['Guard salary', 'Two guards', 18000, 110],
  ['Guard salary', 'Two guards', 18000, 80],
  ['Guard salary', 'Two guards', 18000, 50],
  ['Common area electricity', 'Lift, stairs and pump meter', 5800, 70],
  ['Common area electricity', 'Lift, stairs and pump meter', 6200, 40],
];

// the steps every finished job went through, and how far through the job each one happened
// [status, who did it, share of the time the job took, note]
function historyFor(job, data) {
  const vendorName = data.users[job.vendor].name;
  const techName = data.users[job.technician].name;
  return [
    [S.SUBMITTED, job.by, 0, ''],
    [S.APPROVED, 'farhana', 0.05, ''],
    [S.VENDOR_REQUESTED, 'farhana', 0.06, `Sent to ${vendorName}`],
    [S.INSPECTION_SCHEDULED, job.vendor, 0.15, techName],
    [S.QUOTE_PENDING, job.technician, 0.3, 'Quote posted'],
    [S.REPAIR_SCHEDULED, 'farhana', 0.4, `Quote accepted at ৳${job.amount.toLocaleString('en-IN')}`],
    [S.IN_PROGRESS, job.technician, 0.6, ''],
    [S.PENDING_VERIFICATION, job.technician, 0.85, 'Work done'],
    [S.COMPLETED, job.by, 1, 'Confirmed fixed by the resident'],
  ];
}

module.exports = async function seedAnalytics(data) {
  const { greenView } = data.buildings;
  const { farhana } = data.users;
  let quoteNo = 15;
  let spent = 0;

  for (const job of jobs) {
    const start = ago(job.daysAgo, 9);
    const at = (share) => new Date(start.getTime() + share * job.took * DAY_MS);

    const statusHistory = historyFor(job, data).map(([status, who, share, note]) => ({
      status, by: data.users[who]._id, note, at: at(share),
    }));
    const completedAt = at(1);
    const asset = job.asset ? data.assets[job.asset] : null;

    const request = await Request.create({
      code: job.code,
      reportedBy: data.users[job.by]._id,
      building: greenView._id,
      scope: job.flat ? 'flat' : 'common',
      flat: job.flat ? data.flats[job.flat]._id : null,
      area: job.area,
      asset: asset ? asset._id : null,
      category: job.category,
      priority: job.priority,
      title: job.title,
      description: job.description,
      handler: 'manager',
      billTo: job.flat ? 'occupant' : 'fund',
      status: S.COMPLETED,
      statusHistory,
      vendor: data.users[job.vendor]._id,
      technician: data.users[job.technician]._id,
      inspectionVisit: { at: at(0.25), endAt: new Date(at(0.25).getTime() + 60 * 60 * 1000) },
      repairVisit: { at: at(0.6), endAt: new Date(at(0.6).getTime() + 2 * 60 * 60 * 1000) },
      completedAt,
      rating: { stars: job.stars, comment: job.comment },
      vendorPaid: true,
      createdAt: start,
    });
    data.requests[job.code] = request;

    // the accepted quote: visit fee, about 40% parts, the rest labour
    const visitFee = job.category === 'Lift' ? 1000 : 300;
    const parts = Math.round((job.amount * 0.4) / 100) * 100;
    await Quote.create({
      code: `QT-${String(quoteNo).padStart(4, '0')}`,
      request: request._id,
      vendor: data.users[job.vendor]._id,
      technician: data.users[job.technician]._id,
      diagnosis: job.diagnosis,
      visitFee,
      labour: job.amount - visitFee - parts,
      parts,
      status: 'Accepted',
      offers: [{ by: data.users[job.technician]._id, amount: job.amount, at: at(0.3) }],
      createdAt: at(0.3),
    });
    quoteNo += 1;

    // the manager paid the vendor the day after the resident confirmed it
    await FundEntry.create({
      building: greenView._id,
      amount: -job.amount,
      kind: 'vendorPayment',
      text: `Vendor payment for ${job.code}`,
      request: request._id,
      vendor: data.users[job.vendor]._id,
      by: farhana._id,
      at: new Date(completedAt.getTime() + DAY_MS),
    });
    spent += job.amount;
  }

  for (const [name, details, amount, daysAgo] of pastSpending) {
    await FundEntry.create({ building: greenView._id, amount: -amount, kind: 'expense', text: name, details, by: farhana._id, at: ago(daysAgo, 12) });
    spent += amount;
  }

  // the fund opened earlier and with more money, so today's balance stays the same as before
  await FundEntry.updateOne(
    { building: greenView._id, kind: 'openingBalance' },
    { $inc: { amount: spent }, $set: { at: ago(180, 9) } }
  );

  console.log(`Seeded: ${jobs.length} past repairs for analytics`);
};
