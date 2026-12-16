// Member-4: the building funds with a starting balance and some past spending
const ExtraCost = require('../modules/costs/extraCost.model');
const FundEntry = require('../modules/costs/fundEntry.model');

// a date some days before today at a given hour
function ago(days, hour) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

module.exports = async function seedCosts(data) {
  await Promise.all([ExtraCost.deleteMany(), FundEntry.deleteMany()]);

  const { greenView, lakeTower } = data.buildings;
  const { admin, farhana } = data.users;

  await FundEntry.create([
    { building: greenView._id, amount: 100000, kind: 'openingBalance', text: 'Opening balance (demo money)', by: admin._id, at: ago(30, 9) },
    { building: greenView._id, amount: -18000, kind: 'expense', text: 'Guard salary', details: 'Two guards, last month', by: farhana._id, at: ago(20, 11) },
    { building: greenView._id, amount: -6500, kind: 'expense', text: 'Common area electricity', details: 'Lift, stairs and pump meter', by: farhana._id, at: ago(10, 15) },
    { building: lakeTower._id, amount: 80000, kind: 'openingBalance', text: 'Opening balance (demo money)', by: admin._id, at: ago(30, 9) },
  ]);

  console.log('Seeded: building funds');
};
