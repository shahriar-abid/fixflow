const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { startDb, stopDb, clearDb } = require('./db');
const { addUser, createBuilding } = require('./people');
const Asset = require('../modules/assets/asset.model');
const Flat = require('../modules/buildings/flat.model');
const Building = require('../modules/buildings/building.model');
const Complaint = require('../modules/community/complaint.model');
const Meeting = require('../modules/community/meeting.model');
const FundEntry = require('../modules/costs/fundEntry.model');
const MonthlyBill = require('../modules/money/monthlyBill.model');
const OwnerEntry = require('../modules/money/ownerEntry.model');
const RepairBill = require('../modules/money/repairBill.model');
const Withdrawal = require('../modules/money/withdrawal.model');
const Quote = require('../modules/quotes/quote.model');
const Request = require('../modules/requests/request.model');
const { getHome } = require('../modules/home/home.service');
const { listRequestQuotes } = require('../modules/quotes/quote.service');
const { listMyFlats, getMyFlat } = require('../modules/buildings/myFlats.service');

before(startDb);
after(stopDb);
beforeEach(clearDb);

const HOUR = 60 * 60 * 1000;
const later = (hours) => new Date(Date.now() + hours * HOUR);

// 5B: Rahim rents from Nusrat. 7A: Nusrat owns it, nobody lives there.
async function createHome() {
  const home = await createBuilding();
  const nusrat = await addUser('nusrat', 'owner');
  const rahim = await addUser('rahim', 'resident');
  const vendor = await addUser('volt', 'vendor');
  const technician = await addUser('sohel', 'technician', { vendor: vendor._id });
  await Flat.updateOne({ _id: home.flat._id }, { owner: nusrat._id, occupant: rahim._id });
  const empty = await Flat.create({ building: home.building._id, no: '7A', owner: nusrat._id });

  let number = 0;
  const addRequest = (status, fields = {}) => Request.create({
    code: `FX-${++number}`, reportedBy: rahim._id, building: home.building._id, scope: 'flat', flat: home.flat._id,
    category: 'Electrical', priority: 'Low', title: 'Fan stopped', description: 'Bedroom', billTo: 'occupant', status, ...fields,
  });
  const addQuote = (request, status) => Quote.create({
    code: `QT-${request.code}`, request: request._id, vendor: vendor._id, technician: technician._id, diagnosis: 'Motor',
    visitFee: 500, labour: 1000, parts: 500, status, offers: [{ by: technician._id, amount: 2000 }],
  });
  const addMonthlyBill = (flat, payer, fields) => MonthlyBill.create({
    code: `MB-${++number}`, building: home.building._id, flat: flat._id, month: '2026-11', payer: payer._id, owner: nusrat._id,
    serviceCharge: 3500, total: 3500, ...fields,
  });
  const addRepairBill = async (request, payer, status, amount) => RepairBill.create({
    code: `RB-${++number}`, request: request._id, quote: (await addQuote(request, 'Accepted'))._id,
    building: home.building._id, flat: request.flat, payer: payer._id, amount, status,
  });
  return { ...home, nusrat, rahim, vendor, technician, empty, addRequest, addQuote, addMonthlyBill, addRepairBill };
}

test('a resident sees their open requests, what they owe and the building news', async () => {
  const home = await createHome();
  await home.addRequest('Submitted');
  await home.addRequest('Pending Verification');
  const done = await home.addRequest('Completed');
  await home.addRequest('In Progress', { reportedBy: home.nusrat._id, scope: 'common', flat: null, area: 'Lift', billTo: 'fund' });
  await home.addMonthlyBill(home.flat, home.rahim, { rent: 20000, total: 23500 });
  // "Added" waits for the next monthly bill, so it is not owed yet
  await home.addRepairBill(done, home.rahim, 'Added', 2000);
  await Meeting.create({ building: home.building._id, at: later(48), place: 'Lobby' });

  const data = await getHome(home.rahim);
  assert.deepEqual(data.requests.map((request) => request.status), ['Pending Verification', 'Submitted']);
  assert.deepEqual(data.owed, { bills: 1, amount: 23500 });
  assert.equal(data.moveInDue, true);
  assert.equal(data.flats.length, 0);
  assert.equal(data.news.length, 1);
  assert.equal(data.news[0].issues.length, 1);
  assert.equal(data.news[0].nextMeeting.place, 'Lobby');
});

test('a resident without a flat still gets a home page', async () => {
  await createHome();
  const data = await getHome(await addUser('new', 'resident'));
  assert.deepEqual([data.news, data.requests, data.flats], [[], [], []]);
  assert.equal(data.moveInDue, false);
});

test('the payer is asked to answer the quote only while it waits for them', async () => {
  const home = await createHome();
  const request = await home.addRequest('Quote Pending', { handler: 'payer', billTo: 'owner' });
  const quote = await home.addQuote(request, 'Pending');

  assert.equal((await getHome(home.nusrat)).quotesToAnswer[0].code, request.code);
  assert.equal((await getHome(home.rahim)).quotesToAnswer.length, 0);
  assert.equal((await getHome(home.manager)).quotesToAnswer.length, 0);

  // countered: the vendor answers next
  await Quote.updateOne({ _id: quote._id }, { status: 'Countered' });
  assert.equal((await getHome(home.nusrat)).quotesToAnswer.length, 0);
  assert.equal((await getHome(home.vendor)).quotesToRevise, 1);
});

test("a flat's owner can read a quote that someone else answers", async () => {
  const home = await createHome();
  const request = await home.addRequest('Quote Pending');
  await home.addQuote(request, 'Pending');

  const data = await listRequestQuotes(home.nusrat, request._id);
  assert.equal(data.quotes.length, 1);
  assert.equal(data.canDecide, false);
  const stranger = await addUser('stranger', 'owner');
  await assert.rejects(listRequestQuotes(stranger, request._id), { statusCode: 403 });
});

test('an owner sees each flat with its rent, repair costs and open repairs', async () => {
  const home = await createHome();
  await home.addMonthlyBill(home.flat, home.rahim, { rent: 20000, total: 23500, status: 'Paid' });
  await home.addMonthlyBill(home.empty, home.nusrat, {});
  const done = await home.addRequest('Completed', { billTo: 'owner' });
  await home.addRepairBill(done, home.nusrat, 'Unpaid', 2000);
  await home.addRequest('Submitted');
  await OwnerEntry.create({ owner: home.nusrat._id, building: home.building._id, amount: 20000, kind: 'rent', text: 'Rent', by: home.rahim._id });

  // already asked for, so it cannot be withdrawn again
  await Withdrawal.create({ owner: home.nusrat._id, building: home.building._id, amount: 5000, bankDetails: 'City Bank' });

  const data = await getHome(home.nusrat);
  assert.deepEqual(data.owed, { bills: 2, amount: 5500 });
  assert.equal(data.rentAvailable, 15000);
  const [rented, vacant] = data.flats;
  assert.deepEqual([rented.no, rented.occupant.name, rented.openRepairs, rented.rentCollected, rented.repairCosts], ['5B', 'rahim', 1, 20000, 2000]);
  assert.deepEqual([vacant.no, vacant.occupant, vacant.rentCollected], ['7A', null, 0]);
});

test('a resident who owns a flat sees it too', async () => {
  const home = await createHome();
  await Flat.updateOne({ _id: home.empty._id }, { owner: home.rahim._id });
  assert.deepEqual((await getHome(home.rahim)).flats.map((flat) => flat.no), ['7A']);
  assert.equal((await listMyFlats(home.rahim)).length, 1);
});

test('someone living in their own flat is not asked for a move-in check', async () => {
  const home = await createHome();
  await Flat.updateOne({ _id: home.flat._id }, { owner: home.rahim._id });
  assert.equal((await getHome(home.rahim)).moveInDue, false);
});

test('the flat page shows repairs and appliances to its owner only', async () => {
  const home = await createHome();
  await home.addRequest('Completed');
  await Asset.create({ code: 'AST-1', building: home.building._id, flat: home.flat._id, name: 'Bedroom AC', type: 'AC', status: 'Needs Repair' });
  await Asset.create({ code: 'AST-2', building: home.building._id, flat: home.flat._id, name: 'Old AC', type: 'AC', status: 'Retired' });

  const data = await getMyFlat(home.nusrat, home.flat._id);
  assert.equal(data.flat.no, '5B');
  assert.equal(data.requests.length, 1);
  assert.deepEqual(data.assets.map((asset) => asset.name), ['Bedroom AC']);
  await assert.rejects(getMyFlat(home.rahim, home.flat._id), { statusCode: 404 });
});

test('the manager sees what waits in every step, only for their own building', async () => {
  const home = await createHome();
  await home.addRequest('Submitted');
  await home.addRequest('Approved');
  await home.addRequest('Vendor Requested');
  await home.addRequest('Pending Verification');
  await home.addRequest('Reopened');
  await home.addQuote(await home.addRequest('Quote Pending'), 'Pending');
  const unpaid = await home.addRequest('Completed', { vendor: home.vendor._id });
  await home.addRepairBill(unpaid, home.rahim, 'Unpaid', 2000);
  await home.addMonthlyBill(home.flat, home.rahim, {});
  await Complaint.create({ building: home.building._id, by: home.rahim._id, title: 'Noise', body: 'Every night' });
  await FundEntry.create({ building: home.building._id, amount: 50000, kind: 'openingBalance', text: 'Start', by: home.admin._id });
  const other = await Building.create({ name: 'Lake Tower', address: 'Gulshan' });
  await home.addRequest('Submitted', { building: other._id });

  const data = await getHome(home.manager);
  assert.equal(data.toReview, 1);
  assert.equal(data.toSend, 1);
  assert.equal(data.waitingForVendor, 1);
  assert.equal(data.toCheck, 2);
  assert.equal(data.quotesToAnswer.length, 1);
  assert.equal(data.vendorsToPay, 1);
  assert.equal(data.openComplaints, 1);
  assert.deepEqual(data.unpaidBills, { bills: 2, amount: 5500 });
  assert.deepEqual(data.fund, { total: 50000, owed: 0, balance: 50000 });
  assert.equal(data.nextMeeting, null);
});

test('a vendor sees new jobs, upcoming visits and the money received', async () => {
  const home = await createHome();
  const mine = { vendor: home.vendor._id, technician: home.technician._id };
  await home.addRequest('Vendor Requested', { vendor: home.vendor._id });
  await home.addRequest('Inspection Scheduled', { ...mine, inspectionVisit: { at: later(2), endAt: later(3) } });
  await home.addRequest('Inspection Scheduled', { ...mine, inspectionVisit: { at: later(-3), endAt: later(-2) } });
  // cancelled: the visit does not happen
  await home.addRequest('Cancelled', { ...mine, inspectionVisit: { at: later(2), endAt: later(3) } });
  await home.addQuote(await home.addRequest('Quote Pending', mine), 'Pending');
  await FundEntry.create({ building: home.building._id, amount: -1500, kind: 'vendorPayment', text: 'Paid', vendor: home.vendor._id, by: home.manager._id });

  const data = await getHome(home.vendor);
  assert.equal(data.newJobs, 1);
  assert.equal(data.quotesWaiting, 1);
  assert.equal(data.visits.length, 1);
  assert.equal(data.visits[0].technician, 'sohel');
  assert.equal(data.received, 1500);
  assert.equal(data.payments.length, 1);
});

test('a technician sees their visits, jobs to quote and jobs to finish', async () => {
  const home = await createHome();
  const mine = { vendor: home.vendor._id, technician: home.technician._id };
  await home.addRequest('Inspection Scheduled', { ...mine, inspectionVisit: { at: later(2), endAt: later(3) } });
  await home.addRequest('In Progress', { ...mine, repairVisit: { at: later(-2), endAt: later(-1) } });
  await home.addRequest('Inspection Scheduled', { vendor: home.vendor._id, inspectionVisit: { at: later(2), endAt: later(3) } });

  const data = await getHome(home.technician);
  assert.equal(data.visits.length, 1);
  assert.equal(data.jobsToQuote, 1);
  assert.deepEqual(data.jobsToFinish.map((job) => job.status), ['In Progress']);
  assert.deepEqual(data.weather, []);
});

test('the admin sees every building and the company flats', async () => {
  const home = await createHome();
  await Building.create({ name: 'Lake Tower', address: 'Gulshan' });
  await Flat.create({ building: home.building._id, no: '2A', owner: home.admin._id });

  const data = await getHome(home.admin);
  assert.deepEqual(data.buildings.map((building) => building.name), ['Green View', 'Lake Tower']);
  assert.deepEqual(data.withoutManager, ['Lake Tower']);
  assert.equal(data.company.flats, 1);
  assert.deepEqual(data.owed, { bills: 0, amount: 0 });
});
