// the rented flats; bills are made by the manager with "Generate this month's bills"
const MonthlyBill = require('../modules/money/monthlyBill.model');
const OwnerEntry = require('../modules/money/ownerEntry.model');
const RepairBill = require('../modules/money/repairBill.model');
const Tenancy = require('../modules/money/tenancy.model');
const Withdrawal = require('../modules/money/withdrawal.model');

const tenancies = [
  { flat: '5B', tenant: 'rahim', rent: 25000, since: '2026-03-01' },
  { flat: '6B', tenant: 'tania', rent: 22000, since: '2026-06-01' },
  { flat: '9B', tenant: 'mitu', rent: 24000, since: '2026-08-01' },
];

module.exports = async function seedMoney(data) {
  await Promise.all([MonthlyBill, OwnerEntry, RepairBill, Tenancy, Withdrawal].map((model) => model.deleteMany()));

  for (const { flat, tenant, rent, since } of tenancies) {
    await Tenancy.create({
      flat: data.flats[flat]._id, building: data.buildings.greenView._id, tenant: data.users[tenant]._id, rent, since: new Date(since),
    });
  }
  console.log(`Seeded: ${tenancies.length} rented flats`);
};
