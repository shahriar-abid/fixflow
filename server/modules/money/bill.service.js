// Repair bills, monthly bills and paying them with demo money.

const AppError = require('../../shared/AppError');
const { nextNumber } = require('../../shared/counter.model');
const User = require('../auth/user.model');
const Building = require('../buildings/building.model');
const Flat = require('../buildings/flat.model');
const { findAcceptedQuote, findExtras, addUp } = require('../costs/cost.service');
const FundEntry = require('../costs/fundEntry.model');
const { oneAtATime, buildingOf } = require('../costs/fund.service');
const { notify } = require('../notifications/notification.service');
const { taka } = require('../quotes/quote.service');
const MonthlyBill = require('./monthlyBill.model');
const OwnerEntry = require('./ownerEntry.model');
const RepairBill = require('./repairBill.model');
const Tenancy = require('./tenancy.model');
const Withdrawal = require('./withdrawal.model');
const { getBalances } = require('./withdrawal.service');

// "2026-12" in Dhaka, wherever the server runs
function currentMonth() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }).slice(0, 7);
}

async function newCode(prefix, counter) {
  const number = await nextNumber(counter);
  return `${prefix}-${String(number).padStart(4, '0')}`;
}

// Repair bills

// called when a repair is completed; a common-area repair is paid by the building
async function createRepairBill(request) {
  if (request.scope !== 'flat' || request.billTo === 'fund') return null;

  const quote = await findAcceptedQuote(request);
  const flat = await Flat.findById(request.flat);
  const payer = request.billTo === 'owner' ? flat.owner : flat.occupant;
  if (!quote || !payer) return null;
  if (await RepairBill.exists({ quote: quote._id })) return null;

  // the final bill: the accepted quote plus the approved extra costs
  const { actual } = addUp(quote, await findExtras(request, quote));
  const bill = await RepairBill.create({
    code: await newCode('RB', 'repairBill'),
    request: request._id,
    quote: quote._id,
    building: request.building,
    flat: flat._id,
    payer,
    amount: actual,
  });
  await notify(payer, `${request.code}: the repair costs ${taka(actual)}. You can pay it under My money.`);
  return bill;
}

// a reopened repair is not finished, so nobody owes for it yet; visit fees stay
function removeUnpaidRepairBill(requestId) {
  return RepairBill.deleteMany({ request: requestId, kind: { $ne: 'visitFee' }, status: { $in: ['Unpaid', 'Added'] } });
}

// the name of a bill in the fund's history
function billName(bill) {
  return `${bill.kind === 'visitFee' ? 'Visit fee' : 'Repair bill'} ${bill.code}`;
}

async function findOwnBill(Model, user, id) {
  const bill = await Model.findById(id);
  if (!bill) throw new AppError(404, 'Bill not found');
  if (!bill.payer.equals(user._id)) throw new AppError(403, 'This bill is not yours');
  return bill;
}

// only for the person living in the flat: they get a monthly bill
async function addToMonthlyBill(user, id) {
  const bill = await findOwnBill(RepairBill, user, id);
  if (!(await Flat.exists({ _id: bill.flat, occupant: user._id }))) {
    throw new AppError(409, 'You do not live in this flat, so pay this bill now');
  }
  const updated = await RepairBill.findOneAndUpdate(
    { _id: bill._id, status: 'Unpaid' }, { status: 'Added' }, { returnDocument: 'after' }
  );
  if (!updated) throw new AppError(409, `This bill is already ${bill.status}`);
  return updated;
}

// Paying: everything in one transaction, so money cannot leave the wallet without arriving

// the filter checks the balance, so two payments cannot spend the same money
async function takeFromWallet(user, amount, session) {
  const paid = await User.findOneAndUpdate(
    { _id: user._id, walletBalance: { $gte: amount } },
    { $inc: { walletBalance: -amount } },
    { session }
  );
  if (!paid) throw new AppError(409, `Not enough money in your wallet. This bill is ${taka(amount)}.`);
}

async function payRepairBill(user, id) {
  const own = await findOwnBill(RepairBill, user, id);
  if (own.status === 'Billed') throw new AppError(409, 'This is part of your monthly bill. Pay that one.');

  return RepairBill.db.transaction(async (session) => {
    const bill = await RepairBill.findOneAndUpdate(
      { _id: id, status: { $in: ['Unpaid', 'Added'] } },
      { status: 'Paid', paidAt: new Date() },
      { session, returnDocument: 'after' }
    );
    if (!bill) throw new AppError(409, 'This bill is already paid');

    await takeFromWallet(user, bill.amount, session);
    await FundEntry.create([{
      building: bill.building, amount: bill.amount, kind: 'repairBill',
      text: billName(bill), request: bill.request, by: user._id,
    }], { session });
    return bill;
  });
}

async function payMonthlyBill(user, id) {
  await findOwnBill(MonthlyBill, user, id);

  return MonthlyBill.db.transaction(async (session) => {
    const bill = await MonthlyBill.findOneAndUpdate(
      { _id: id, status: 'Unpaid' },
      { status: 'Paid', paidAt: new Date() },
      { session, returnDocument: 'after' }
    ).populate('flat', 'no');
    if (!bill) throw new AppError(409, 'This bill is already paid');

    await takeFromWallet(user, bill.total, session);

    const common = { building: bill.building, by: user._id };
    const name = `flat ${bill.flat.no}, ${bill.month}`;
    const entries = [];
    if (bill.serviceCharge > 0) {
      entries.push({ ...common, amount: bill.serviceCharge, kind: 'serviceCharge', text: `Service charge, ${name}` });
    }
    if (bill.rent > 0) {
      entries.push({ ...common, amount: bill.rent, kind: 'rent', text: `Rent, ${name}` });
      // the fund holds the rent, but it belongs to the owner
      await OwnerEntry.create([{ ...common, owner: bill.owner, amount: bill.rent, kind: 'rent', text: `Rent, ${name}` }], { session });
    }
    const repairs = await RepairBill.find({ _id: { $in: bill.repairBills } }).session(session);
    for (const repair of repairs) {
      entries.push({ ...common, amount: repair.amount, kind: 'repairBill', text: billName(repair), request: repair.request });
    }
    await FundEntry.create(entries, { session, ordered: true });
    await RepairBill.updateMany({ _id: { $in: bill.repairBills } }, { status: 'Paid', paidAt: new Date() }, { session });
    return bill;
  });
}

// there is no payment gateway: the wallet is filled with demo money
async function addDemoMoney(user, amount) {
  const updated = await User.findByIdAndUpdate(user._id, { $inc: { walletBalance: amount } }, { returnDocument: 'after' });
  return updated.walletBalance;
}

// everything on the "My money" page
async function getMine(user) {
  const [me, monthlyBills, repairBills, myWithdrawals, entries, balances, home] = await Promise.all([
    User.findById(user._id),
    MonthlyBill.find({ payer: user._id }).sort({ createdAt: -1 }).populate('flat', 'no').populate('building', 'name').populate('repairBills', 'code amount'),
    RepairBill.find({ payer: user._id }).sort({ createdAt: -1 }).populate('flat', 'no').populate('request', 'code title'),
    Withdrawal.find({ owner: user._id }).sort({ createdAt: -1 }).populate('building', 'name'),
    OwnerEntry.find({ owner: user._id }).sort({ at: -1 }).populate('building', 'name'),
    getBalances(user._id),
    Flat.findOne({ occupant: user._id }),
  ]);
  return {
    wallet: me.walletBalance,
    monthlyBills,
    repairBills,
    // the flat whose repair bills can wait for the monthly bill
    homeFlat: home ? home._id : null,
    balances,
    entries,
    withdrawals: myWithdrawals,
  };
}

// Manager: rent and monthly bills

async function setTenancy(manager, flatId, { rent, since }) {
  const flat = await Flat.findById(flatId);
  if (!flat) throw new AppError(404, 'Flat not found');
  if (!flat.building.equals(buildingOf(manager))) throw new AppError(403, 'This flat is not in your building');
  if (!flat.occupant) throw new AppError(409, 'Nobody lives in this flat');
  if (flat.occupant.equals(flat.owner)) throw new AppError(409, 'The owner lives here, so there is no rent');

  return Tenancy.findOneAndUpdate(
    { flat: flat._id, endedAt: null },
    { building: flat.building, tenant: flat.occupant, rent, since },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );
}

function listTenancies(manager) {
  return Tenancy.find({ building: buildingOf(manager), endedAt: null });
}

// Who pays this month: the person living there (plus rent if they are not the owner),
// or the owner of a vacant flat. Returns null when the rent is not set yet.
async function readCharges(flat, building) {
  const charges = { payer: flat.occupant || flat.owner, serviceCharge: building.serviceCharge, rent: 0, repairs: [] };
  if (!flat.occupant) return charges;

  if (!flat.occupant.equals(flat.owner)) {
    const tenancy = await Tenancy.findOne({ flat: flat._id, tenant: flat.occupant, endedAt: null });
    if (!tenancy) return null;
    charges.rent = tenancy.rent;
  }
  charges.repairs = await RepairBill.find({ flat: flat._id, payer: flat.occupant, status: 'Added' });
  return charges;
}

// bills every flat of the building that has no bill this month yet
function generateBills(manager) {
  const buildingId = buildingOf(manager);

  // one at a time, so a double click cannot make two bills for a flat
  return oneAtATime(async () => {
    const month = currentMonth();
    const building = await Building.findById(buildingId);
    const flats = await Flat.find({ building: buildingId }).sort('no');
    const result = { created: 0, withoutRent: [] };

    for (const flat of flats) {
      if (await MonthlyBill.exists({ flat: flat._id, month })) continue;

      const charges = await readCharges(flat, building);
      if (!charges) {
        result.withoutRent.push(flat.no);
        continue;
      }
      const { payer, serviceCharge, rent, repairs } = charges;
      const total = serviceCharge + rent + repairs.reduce((sum, repair) => sum + repair.amount, 0);
      if (total === 0) continue;

      const code = await newCode('MB', 'monthlyBill');
      const repairIds = repairs.map((repair) => repair._id);
      await MonthlyBill.db.transaction(async (session) => {
        const billed = await RepairBill.updateMany({ _id: { $in: repairIds }, status: 'Added' }, { status: 'Billed' }, { session });
        if (billed.modifiedCount !== repairIds.length) {
          throw new AppError(409, `A repair bill of flat ${flat.no} just changed. Generate again.`);
        }
        await MonthlyBill.create([{
          code, building: buildingId, flat: flat._id, month, payer, owner: flat.owner, serviceCharge, rent, repairBills: repairIds, total,
        }], { session });
      });
      await notify(payer, `Your bill for flat ${flat.no}, ${month} is ${taka(total)}.`);
      result.created += 1;
    }
    return result;
  });
}

// the manager's Bills tab
async function getBuildingBills(manager) {
  const building = buildingOf(manager);
  const [monthlyBills, repairBills] = await Promise.all([
    MonthlyBill.find({ building }).sort({ month: -1, createdAt: 1 }).populate('flat', 'no').populate('payer', 'name'),
    RepairBill.find({ building }).sort({ createdAt: -1 }).populate('flat', 'no').populate('payer', 'name').populate('request', 'code title'),
  ]);
  return { month: currentMonth(), monthlyBills, repairBills };
}

module.exports = {
  currentMonth,
  createRepairBill,
  removeUnpaidRepairBill,
  addToMonthlyBill,
  payRepairBill,
  payMonthlyBill,
  addDemoMoney,
  getMine,
  setTenancy,
  listTenancies,
  generateBills,
  getBuildingBills,
};
