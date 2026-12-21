// The visit fee of a rejected quote is still paid: by the job's payer, and to the vendor.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { startDb, stopDb, clearDb } = require('./db');
const { addUser, createBuilding } = require('./people');
const Flat = require('../modules/buildings/flat.model');
const FundEntry = require('../modules/costs/fundEntry.model');
const fund = require('../modules/costs/fund.service');
const { getHome } = require('../modules/home/home.service');
const bills = require('../modules/money/bill.service');
const RepairBill = require('../modules/money/repairBill.model');
const Quote = require('../modules/quotes/quote.model');
const { rejectQuote } = require('../modules/quotes/quote.service');
const Request = require('../modules/requests/request.model');
const { confirmRepair, reopenRequest } = require('../modules/requests/request.service');

before(async () => {
  await startDb();
  await RepairBill.init();
});
after(stopDb);
beforeEach(clearDb);

// Rahim lives in Nusrat's flat. A technician has posted a quote of 2000, 500 of it is the visit fee.
async function createJob(fields = {}, visitFee = 500) {
  const home = await createBuilding();
  const owner = await addUser('nusrat', 'owner', { walletBalance: 5000 });
  const tenant = await addUser('rahim', 'resident', { walletBalance: 5000 });
  await Flat.updateOne({ _id: home.flat._id }, { owner: owner._id, occupant: tenant._id });
  const vendor = await addUser('volt', 'vendor');
  const technician = await addUser('sohel', 'technician', { vendor: vendor._id });
  const request = await Request.create({
    code: 'FX-1', reportedBy: tenant._id, building: home.building._id, scope: 'flat', flat: home.flat._id,
    category: 'Electrical', priority: 'Low', title: 'Fan stopped', description: 'Bedroom fan', billTo: 'occupant',
    status: 'Quote Pending', vendor: vendor._id, technician: technician._id, ...fields,
  });
  const quote = await addQuote(request, 'QT-1', 'Pending', visitFee, vendor, technician);
  return { ...home, owner, tenant, vendor, technician, request, quote };
}

function addQuote(request, code, status, visitFee, vendor, technician) {
  return Quote.create({
    code, request: request._id, vendor: vendor._id, technician: technician._id, diagnosis: 'Motor',
    visitFee, labour: 1000, parts: 500, status, offers: [{ by: technician._id, amount: 1500 + visitFee }],
  });
}

test('a rejected quote bills only the visit fee, to the payer of the job', async () => {
  const job = await createJob({ billTo: 'owner' });
  await rejectQuote(job.manager, job.quote._id, 'Too expensive');

  const bill = await RepairBill.findOne();
  assert.equal(bill.kind, 'visitFee');
  assert.equal(bill.amount, 500);
  assert.ok(bill.payer.equals(job.owner._id));

  await bills.payRepairBill(job.owner, bill._id);
  const entry = await FundEntry.findOne({ kind: 'repairBill' });
  assert.equal(entry.amount, 500);
  assert.match(entry.text, /^Visit fee/);
});

test('for a common area the building pays, so nobody gets a bill', async () => {
  const job = await createJob({ scope: 'common', flat: null, area: 'Lobby', billTo: 'fund' });
  await rejectQuote(job.manager, job.quote._id);
  assert.equal(await RepairBill.countDocuments(), 0);
  assert.equal((await fund.getFund(job.manager)).unpaidVisitFees.length, 1);
});

test('a free visit makes no bill and nothing to pay', async () => {
  const job = await createJob({}, 0);
  await rejectQuote(job.manager, job.quote._id);
  assert.equal(await RepairBill.countDocuments(), 0);
  assert.equal((await fund.getFund(job.manager)).unpaidVisitFees.length, 0);
});

test('two clicks on Reject make one bill', async () => {
  const job = await createJob();
  const results = await Promise.allSettled([1, 2].map(() => rejectQuote(job.manager, job.quote._id)));
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(results.find((result) => result.status === 'rejected').reason.statusCode, 409);
  assert.equal(await RepairBill.countDocuments(), 1);
});

test('the manager pays the vendor the visit fee once, from the fund', async () => {
  const job = await createJob();
  await rejectQuote(job.manager, job.quote._id);
  await assert.rejects(fund.payVisitFee(job.manager, job.quote._id), { statusCode: 409 }); // empty fund

  await FundEntry.create({ building: job.building._id, amount: 3000, kind: 'openingBalance', text: 'Opening', by: job.manager._id });
  const [fee] = (await fund.getFund(job.manager)).unpaidVisitFees;
  assert.equal(fee.amount, 500);
  assert.equal(fee.vendor, 'volt');
  assert.equal((await getHome(job.manager)).vendorsToPay, 1);

  const results = await Promise.allSettled([1, 2].map(() => fund.payVisitFee(job.manager, job.quote._id)));
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(await fund.getBalance(job.building._id), 2500);
  assert.equal((await fund.getFund(job.manager)).unpaidVisitFees.length, 0);
  assert.equal((await fund.listVendorPayments(job.vendor)).length, 1);
});

test('only a rejected quote of the manager\'s own building can be paid this way', async () => {
  const job = await createJob();
  await assert.rejects(fund.payVisitFee(job.manager, job.quote._id), { statusCode: 409 });
  await rejectQuote(job.manager, job.quote._id);
  const other = await addUser('other', 'manager', { building: job.vendor._id });
  await assert.rejects(fund.payVisitFee(other, job.quote._id), { statusCode: 403 });
});

test('quotes rejected before visit fees were billed are left alone', async () => {
  const job = await createJob();
  await Quote.updateOne({ _id: job.quote._id }, { status: 'Rejected' });
  assert.equal((await fund.getFund(job.manager)).unpaidVisitFees.length, 0);
});

test('reopening the repair later keeps the visit fee bill of the earlier vendor', async () => {
  const job = await createJob();
  await rejectQuote(job.manager, job.quote._id);

  // another vendor did the repair
  const vendor = await addUser('spark', 'vendor');
  const technician = await addUser('jamal', 'technician', { vendor: vendor._id });
  await addQuote(job.request, 'QT-2', 'Accepted', 300, vendor, technician);
  await Request.updateOne({ _id: job.request._id }, { vendor: vendor._id, technician: technician._id, status: 'Pending Verification' });
  await confirmRepair(job.tenant, job.request._id);
  assert.equal(await RepairBill.countDocuments(), 2);

  await reopenRequest(job.tenant, job.request._id, 'Stopped again');
  const left = await RepairBill.find();
  assert.deepEqual(left.map((bill) => bill.kind), ['visitFee']);
});

test('reopening also removes a repair bill saved before bills had a kind', async () => {
  const job = await createJob();
  await Quote.updateOne({ _id: job.quote._id }, { status: 'Accepted' });
  await Request.updateOne({ _id: job.request._id }, { status: 'Pending Verification' });
  await confirmRepair(job.tenant, job.request._id);
  await RepairBill.collection.updateMany({}, { $unset: { kind: 1 } });

  await reopenRequest(job.tenant, job.request._id, 'Stopped again');
  assert.equal(await RepairBill.countDocuments(), 0);
});
