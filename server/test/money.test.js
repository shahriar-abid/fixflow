const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { startDb, stopDb, clearDb } = require('./db');
const { addUser, createBuilding } = require('./people');
const User = require('../modules/auth/user.model');
const Flat = require('../modules/buildings/flat.model');
const Quote = require('../modules/quotes/quote.model');
const ExtraCost = require('../modules/costs/extraCost.model');
const FundEntry = require('../modules/costs/fundEntry.model');
const Request = require('../modules/requests/request.model');
const RepairBill = require('../modules/money/repairBill.model');
const MonthlyBill = require('../modules/money/monthlyBill.model');
const Withdrawal = require('../modules/money/withdrawal.model');
const { confirmRepair, reopenRequest } = require('../modules/requests/request.service');
const { setOccupant } = require('../modules/buildings/building.service');
const { setActive } = require('../modules/users/user.service');
const fund = require('../modules/costs/fund.service');
const { decideExtra } = require('../modules/costs/cost.service');
const bills = require('../modules/money/bill.service');
const withdrawals = require('../modules/money/withdrawal.service');
const { getFinance } = require('../modules/money/finance.service');

before(async () => {
  await startDb();
  await Promise.all([MonthlyBill.init(), RepairBill.init(), Withdrawal.init()]);
});
after(stopDb);
beforeEach(clearDb);

// Rahim rents 5B from Nusrat for 20000; the service charge is 3500
async function createHome() {
  const home = await createBuilding();
  const owner = await addUser('nusrat', 'owner', { walletBalance: 5000 });
  const tenant = await addUser('rahim', 'resident', { walletBalance: 30000 });
  await Flat.updateOne({ _id: home.flat._id }, { owner: owner._id, occupant: tenant._id });
  await bills.setTenancy(home.manager, home.flat._id, { rent: 20000, since: new Date('2026-01-01') });
  return { ...home, owner, tenant };
}

// a repair in the flat, waiting for the tenant's check: quote 2000 + approved extra 500
async function addRepair(home, billTo) {
  const vendor = await addUser('volt', 'vendor');
  const technician = await addUser('sohel', 'technician', { vendor: vendor._id });
  const request = await Request.create({
    code: 'FX-1', reportedBy: home.tenant._id, building: home.building._id, scope: 'flat', flat: home.flat._id,
    category: 'Electrical', priority: 'Low', title: 'Fan stopped', description: 'Bedroom fan', billTo,
    status: 'Pending Verification', vendor: vendor._id, technician: technician._id,
  });
  await Quote.create({
    code: 'QT-1', request: request._id, vendor: vendor._id, technician: technician._id, diagnosis: 'Motor',
    visitFee: 500, labour: 1000, parts: 500, status: 'Accepted', offers: [{ by: technician._id, amount: 2000 }],
  });
  await ExtraCost.create({ request: request._id, amount: 500, reason: 'Wire', requestedBy: technician._id, status: 'Approved' });
  return request;
}

const wallet = async (user) => (await User.findById(user._id)).walletBalance;

test('the tenant pays service charge and rent; the rent belongs to the owner', async () => {
  const home = await createHome();
  await bills.generateBills(home.manager);

  const { monthlyBills: [bill] } = await bills.getMine(home.tenant);
  assert.equal(bill.total, 23500);
  await bills.payMonthlyBill(home.tenant, bill._id);

  assert.equal(await wallet(home.tenant), 6500);
  assert.deepEqual(await fund.getMoney(home.building._id), { total: 23500, owed: 20000, balance: 3500 });
  const { balances } = await bills.getMine(home.owner);
  assert.equal(balances[0].balance, 20000);
});

test('the building cannot spend the owners\' rent', async () => {
  const home = await createHome();
  await bills.generateBills(home.manager);
  const bill = await MonthlyBill.findOne();
  await bills.payMonthlyBill(home.tenant, bill._id);

  await assert.rejects(fund.addExpense(home.manager, { name: 'Guard', amount: 3501 }), { statusCode: 409 });
  await fund.addExpense(home.manager, { name: 'Guard', amount: 3500 });
});

test('generating twice does not bill twice, and a bill is paid once', async () => {
  const home = await createHome();
  assert.equal((await bills.generateBills(home.manager)).created, 1);
  assert.equal((await bills.generateBills(home.manager)).created, 0);

  const bill = await MonthlyBill.findOne();
  const results = await Promise.allSettled([1, 2].map(() => bills.payMonthlyBill(home.tenant, bill._id)));
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(await wallet(home.tenant), 6500);
});

test('an owner pays no rent at home and the service charge of a vacant flat', async () => {
  const home = await createHome();
  const sabbir = await addUser('sabbir', 'resident');
  await Flat.create({ building: home.building._id, no: '3A', owner: sabbir._id, occupant: sabbir._id });
  await Flat.create({ building: home.building._id, no: '7A', owner: home.owner._id });

  await bills.generateBills(home.manager);

  assert.equal((await MonthlyBill.findOne({ payer: sabbir._id })).total, 3500);
  assert.equal((await MonthlyBill.findOne({ payer: home.owner._id })).total, 3500);
});

test('a rented flat without a rent is skipped and reported', async () => {
  const home = await createHome();
  const tania = await addUser('tania', 'resident');
  await Flat.create({ building: home.building._id, no: '6B', owner: home.admin._id, occupant: tania._id });

  const result = await bills.generateBills(home.manager);
  assert.deepEqual(result, { created: 1, withoutRent: ['6B'] });
});

test('a bill is not paid without enough money, or by someone else', async () => {
  const home = await createHome();
  await User.updateOne({ _id: home.tenant._id }, { walletBalance: 100 });
  await bills.generateBills(home.manager);
  const bill = await MonthlyBill.findOne();

  await assert.rejects(bills.payMonthlyBill(home.tenant, bill._id), { statusCode: 409 });
  await assert.rejects(bills.payMonthlyBill(home.owner, bill._id), { statusCode: 403 });
  assert.equal((await MonthlyBill.findOne()).status, 'Unpaid');
  assert.equal(await fund.getBalance(home.building._id), 0);

  await bills.addDemoMoney(home.tenant, 30000);
  await bills.payMonthlyBill(home.tenant, bill._id);
});

test('a confirmed repair is billed to its payer for the actual cost', async () => {
  const home = await createHome();
  const request = await addRepair(home, 'owner');
  await confirmRepair(home.tenant, request._id);

  const bill = await RepairBill.findOne();
  assert.ok(bill.payer.equals(home.owner._id));
  assert.equal(bill.amount, 2500);

  // an owner who does not live there can only pay now
  await assert.rejects(bills.addToMonthlyBill(home.owner, bill._id), { statusCode: 409 });
  await bills.payRepairBill(home.owner, bill._id);
  assert.equal(await wallet(home.owner), 2500);
  assert.equal((await FundEntry.findOne({ kind: 'repairBill' })).amount, 2500);
});

test('a common-area repair makes no bill', async () => {
  const home = await createHome();
  const request = await addRepair(home, 'fund');
  await confirmRepair(home.tenant, request._id);
  assert.equal(await RepairBill.countDocuments(), 0);
});

test('a repair bill added to the monthly bill is paid with it', async () => {
  const home = await createHome();
  const request = await addRepair(home, 'occupant');
  await confirmRepair(home.tenant, request._id);
  const repair = await RepairBill.findOne();
  await bills.addToMonthlyBill(home.tenant, repair._id);
  await bills.generateBills(home.manager);

  const bill = await MonthlyBill.findOne();
  assert.equal(bill.total, 26000);
  await assert.rejects(bills.payRepairBill(home.tenant, repair._id), { statusCode: 409 });
  await bills.payMonthlyBill(home.tenant, bill._id);
  assert.equal((await RepairBill.findOne()).status, 'Paid');
  assert.equal((await fund.getMoney(home.building._id)).balance, 6000);
});

test('reopening a repair removes its unpaid bill', async () => {
  const home = await createHome();
  const request = await addRepair(home, 'occupant');
  await confirmRepair(home.tenant, request._id);
  await reopenRequest(home.tenant, request._id, 'Stopped again');
  assert.equal(await RepairBill.countDocuments(), 0);
});

test('an owner withdraws up to the balance, counting requests already waiting', async () => {
  const home = await createHome();
  await bills.generateBills(home.manager);
  await bills.payMonthlyBill(home.tenant, (await MonthlyBill.findOne())._id);
  const ask = (amount) => withdrawals.requestWithdrawal(home.owner, { building: home.building._id, amount, bankDetails: 'Demo Bank 123' });

  await assert.rejects(ask(20001), { statusCode: 409 });
  const first = await ask(15000);
  await assert.rejects(ask(5001), { statusCode: 409 });
  const second = await ask(5000);

  await withdrawals.disburse(home.manager, first._id, 'TRX-1');
  await withdrawals.decline(home.manager, second._id, 'Wrong account');
  await assert.rejects(withdrawals.disburse(home.manager, first._id, 'TRX-1'), { statusCode: 409 });
  assert.deepEqual(await fund.getMoney(home.building._id), { total: 8500, owed: 5000, balance: 3500 });
});

test('moving out ends the tenancy', async () => {
  const home = await createHome();
  await setOccupant(home.manager, home.building._id, home.flat._id, null);
  assert.equal((await bills.listTenancies(home.manager)).length, 0);
});

test('an account with an unpaid bill or rent to receive cannot be deactivated', async () => {
  const home = await createHome();
  await bills.generateBills(home.manager);
  await setOccupant(home.manager, home.building._id, home.flat._id, null);
  await Flat.updateOne({ _id: home.flat._id }, { owner: home.admin._id });
  await assert.rejects(setActive(home.manager, home.tenant._id, false), { statusCode: 409 });

  await bills.payMonthlyBill(home.tenant, (await MonthlyBill.findOne())._id);
  await setActive(home.manager, home.tenant._id, false);
  await assert.rejects(setActive(home.manager, home.owner._id, false), { statusCode: 409 });
});

test('company finance: building income without rent, and the company\'s own flats apart', async () => {
  const home = await createHome();
  await Flat.updateOne({ _id: home.flat._id }, { owner: home.admin._id });
  await bills.generateBills(home.manager);
  await bills.payMonthlyBill(home.tenant, (await MonthlyBill.findOne())._id);
  await fund.addExpense(home.manager, { name: 'Guard', amount: 1000 });

  const { buildings: [row], company } = await getFinance(home.admin, 'month');
  assert.equal(row.income, 3500);
  assert.equal(row.spending, 1000);
  assert.equal(row.collectionRate, 100);
  assert.deepEqual(company, { flats: 1, occupied: 1, rentCollected: 20000, repairCosts: 0 });
});

test('the vendor is paid the quote plus the approved extra, the same amount the payer is billed', async () => {
  const home = await createHome();
  await FundEntry.create({ building: home.building._id, amount: 10000, kind: 'openingBalance', text: 'Opening', by: home.admin._id });
  const request = await addRepair(home, 'occupant');
  await confirmRepair(home.tenant, request._id);

  const payment = await fund.payVendor(home.manager, request._id);
  assert.equal(payment.amount, -2500);
  assert.equal((await RepairBill.findOne()).amount, 2500);
});

test('an extra approved after completion is added to the bill, but not once the bill is paid', async () => {
  const home = await createHome();
  const request = await addRepair(home, 'occupant');
  const askExtra = () => ExtraCost.create({ request: request._id, amount: 300, reason: 'Tape', requestedBy: request.technician });
  const first = await askExtra();
  await confirmRepair(home.tenant, request._id);

  await decideExtra(home.manager, first._id, 'Approved');
  const bill = await RepairBill.findOne();
  assert.equal(bill.amount, 2800);

  const second = await askExtra();
  await bills.payRepairBill(home.tenant, bill._id);
  await assert.rejects(decideExtra(home.manager, second._id, 'Approved'), { statusCode: 409 });
  await decideExtra(home.manager, second._id, 'Rejected');
});
