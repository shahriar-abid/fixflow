// The rent collected for an owner, and paying it out.

const AppError = require('../../shared/AppError');
const Building = require('../buildings/building.model');
const FundEntry = require('../costs/fundEntry.model');
const { oneAtATime, buildingOf } = require('../costs/fund.service');
const { notify } = require('../notifications/notification.service');
const { taka } = require('../quotes/quote.service');
const OwnerEntry = require('./ownerEntry.model');
const Withdrawal = require('./withdrawal.model');

// One row per building: the rent held there for this owner, and how much of it
// is still free (the rest waits in withdrawal requests).
async function getBalances(ownerId) {
  const [rows, waiting] = await Promise.all([
    OwnerEntry.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: '$building', balance: { $sum: '$amount' } } },
    ]),
    Withdrawal.find({ owner: ownerId, status: 'Pending' }),
  ]);

  const balances = [];
  for (const row of rows) {
    const asked = waiting
      .filter((withdrawal) => withdrawal.building.equals(row._id))
      .reduce((sum, withdrawal) => sum + withdrawal.amount, 0);
    const building = await Building.findById(row._id).select('name');
    balances.push({ building, balance: row.balance, available: row.balance - asked });
  }
  return balances;
}

function requestWithdrawal(owner, { building, amount, bankDetails }) {
  return oneAtATime(async () => {
    const balances = await getBalances(owner._id);
    const row = balances.find((one) => one.building._id.equals(building));
    const available = row ? row.available : 0;
    if (amount > available) throw new AppError(409, `You can withdraw at most ${taka(available)}`);

    const withdrawal = await Withdrawal.create({ owner: owner._id, building, amount, bankDetails });
    const { manager } = await Building.findById(building);
    if (manager) await notify(manager, `${owner.name} asked to withdraw ${taka(amount)}.`);
    return withdrawal;
  });
}

function listForManager(manager) {
  return Withdrawal.find({ building: buildingOf(manager) }).sort({ createdAt: -1 }).populate('owner', 'name');
}

async function findManaged(manager, id) {
  const withdrawal = await Withdrawal.findById(id);
  if (!withdrawal) throw new AppError(404, 'Withdrawal not found');
  if (!withdrawal.building.equals(buildingOf(manager))) throw new AppError(403, 'This withdrawal is not in your building');
  return withdrawal;
}

// changes it only while it is Pending, so it is answered once
async function answer(withdrawal, manager, change, session = null) {
  const updated = await Withdrawal.findOneAndUpdate(
    { _id: withdrawal._id, status: 'Pending' },
    { ...change, answeredBy: manager._id, answeredAt: new Date() },
    { session, returnDocument: 'after' }
  );
  if (!updated) throw new AppError(409, 'This withdrawal was already answered');
  return updated;
}

// the manager already sent the money by bank; now it leaves the balance and the fund
async function disburse(manager, id, reference) {
  const withdrawal = await findManaged(manager, id);
  const { owner, building, amount } = withdrawal;

  const updated = await oneAtATime(() => Withdrawal.db.transaction(async (session) => {
    const done = await answer(withdrawal, manager, { status: 'Disbursed', reference }, session);
    const entry = { building, amount: -amount, kind: 'withdrawal', by: manager._id };
    await OwnerEntry.create([{ ...entry, owner, text: `Withdrawal, reference ${reference}` }], { session });
    await FundEntry.create([{ ...entry, text: 'Owner withdrawal', details: `Reference ${reference}` }], { session });
    return done;
  }));
  await notify(owner, `Your withdrawal of ${taka(amount)} was sent. Reference: ${reference}.`);
  return updated;
}

async function decline(manager, id, declineReason) {
  const withdrawal = await findManaged(manager, id);
  const updated = await answer(withdrawal, manager, { status: 'Declined', declineReason });
  await notify(withdrawal.owner, `Your withdrawal of ${taka(withdrawal.amount)} was declined: ${declineReason}`);
  return updated;
}

module.exports = { getBalances, requestWithdrawal, listForManager, disburse, decline };
