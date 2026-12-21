// The admin's view: is each building doing well, and what do the company's own flats earn?

const { REQUEST_STATUS: S } = require('../../shared/constants');
const Building = require('../buildings/building.model');
const Flat = require('../buildings/flat.model');
const FundEntry = require('../costs/fundEntry.model');
const { getMoney } = require('../costs/fund.service');
const Request = require('../requests/request.model');
const { currentMonth } = require('./bill.service');
const MonthlyBill = require('./monthlyBill.model');
const OwnerEntry = require('./ownerEntry.model');
const RepairBill = require('./repairBill.model');

// rent and withdrawals are the owners' money, not the building's
const INCOME = ['serviceCharge', 'repairBill'];
const SPENDING = ['vendorPayment', 'visitFee', 'expense'];

function sumAmounts(entries) {
  return entries.reduce((sum, entry) => sum + entry.amount, 0);
}

// range: 'month' = since the 1st of this month in Dhaka, 'all' = everything
async function getFinance(admin, range) {
  const month = currentMonth();
  const start = new Date(`${month}-01T00:00:00+06:00`);
  const inRange = (field) => (range === 'month' ? { [field]: { $gte: start } } : {});

  const buildings = [];
  for (const building of await Building.find().sort('name')) {
    const [money, entries, bills, openRepairs] = await Promise.all([
      getMoney(building._id),
      FundEntry.find({ building: building._id, ...inRange('at') }),
      MonthlyBill.find({ building: building._id, month }),
      Request.countDocuments({ building: building._id, status: { $nin: [S.COMPLETED, S.CANCELLED, S.REJECTED] } }),
    ]);
    const billed = bills.reduce((sum, bill) => sum + bill.total, 0);
    const collected = bills.filter((bill) => bill.status === 'Paid').reduce((sum, bill) => sum + bill.total, 0);

    buildings.push({
      _id: building._id,
      name: building.name,
      ...money,
      income: sumAmounts(entries.filter((entry) => INCOME.includes(entry.kind))),
      spending: -sumAmounts(entries.filter((entry) => SPENDING.includes(entry.kind))),
      // this month's bills that are paid, in percent; null = no bills yet
      collectionRate: billed > 0 ? Math.round((collected / billed) * 100) : null,
      openRepairs,
    });
  }

  const [flats, rent, repairs] = await Promise.all([
    Flat.find({ owner: admin._id }),
    OwnerEntry.find({ owner: admin._id, kind: 'rent', ...inRange('at') }),
    RepairBill.find({ payer: admin._id, ...inRange('createdAt') }),
  ]);
  const company = {
    flats: flats.length,
    occupied: flats.filter((flat) => flat.occupant).length,
    rentCollected: sumAmounts(rent),
    repairCosts: sumAmounts(repairs),
  };

  return { month, buildings, company };
}

module.exports = { getFinance };
