// Member-4: sample quotes for the seeded requests
const Quote = require('../modules/quotes/quote.model');
const { Counter } = require('../shared/counter.model');

// a date some days before today at a given hour
function ago(days, hour) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

// request is a key of data.requests, people are keys of data.users
// offer rows: [who, amount, note, days ago, hour]
const quotes = [
  {
    code: 'QT-0027', request: 'FX-1043', vendor: 'volt', technician: 'sohel',
    diagnosis: 'Loose terminal behind the switch board.',
    visitFee: 300, labour: 600, parts: 300, status: 'Accepted',
    offers: [['sohel', 1200, '', 9, 13]],
  },
  {
    code: 'QT-0028', request: 'FX-1039', vendor: 'pipefix', technician: 'rana',
    diagnosis: 'Old pipe section blocked and cracked, needs replacing.',
    visitFee: 300, labour: 1200, parts: 1000, status: 'Accepted',
    offers: [['rana', 2500, 'Replace the pipe section', 13, 13]],
  },
  {
    code: 'QT-0029', request: 'FX-1046', vendor: 'lifttech', technician: 'imran',
    diagnosis: 'Door sensor faulty and the motor brake pads worn.',
    visitFee: 1000, labour: 6000, parts: 11000, status: 'Accepted',
    offers: [
      ['imran', 18000, 'Sensor + brake pads', 4, 15],
      ['farhana', 15000, 'Building fund limit this month; can you do 15,000?', 4, 18],
      ['imran', 16500, 'Lowest possible, parts are imported', 3, 11],
    ],
  },
  {
    code: 'QT-0030', request: 'FX-1045', vendor: 'pipefix', technician: 'rana',
    diagnosis: 'P-trap cracked, joints loose.',
    visitFee: 300, labour: 800, parts: 700, status: 'Accepted',
    offers: [['rana', 1800, 'Replace P-trap, seal joints', 5, 16]],
  },
  {
    code: 'QT-0031', request: 'FX-1047', vendor: 'coolair', technician: 'karim',
    diagnosis: 'Refrigerant low (slow leak at the flare joint); indoor drain pipe blocked.',
    visitFee: 500, labour: 1500, parts: 2000, status: 'Pending',
    offers: [['karim', 4000, 'Gas refill, flare joint re-done, drain cleaned', 2, 17]],
  },
];

module.exports = async function seedQuotes(data) {
  await Quote.deleteMany();
  data.quotes = {};

  for (const item of quotes) {
    const offers = [];
    for (const [who, amount, note, days, hour] of item.offers) {
      offers.push({ by: data.users[who]._id, amount, note, at: ago(days, hour) });
    }

    data.quotes[item.code] = await Quote.create({
      code: item.code,
      request: data.requests[item.request]._id,
      vendor: data.users[item.vendor]._id,
      technician: data.users[item.technician]._id,
      diagnosis: item.diagnosis,
      visitFee: item.visitFee,
      labour: item.labour,
      parts: item.parts,
      status: item.status,
      offers,
      // posted = the first offer
      createdAt: offers[0].at,
    });
  }

  // the next new quote becomes QT-0032
  await Counter.create({ name: 'quote', seq: 31 });
  console.log(`Seeded: ${quotes.length} quotes`);
};
