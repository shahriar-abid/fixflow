// Problems found while checking the whole of Part B.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';
const { startDb, stopDb, clearDb } = require('./db');
const { addUser, createBuilding } = require('./people');
const app = require('../app');
const Flat = require('../modules/buildings/flat.model');
const Building = require('../modules/buildings/building.model');
const User = require('../modules/auth/user.model');
const { setManager, setOccupant } = require('../modules/buildings/building.service');
const { getHome } = require('../modules/home/home.service');
const RepairBill = require('../modules/money/repairBill.model');
const Quote = require('../modules/quotes/quote.model');
const { acceptQuote, rejectQuote } = require('../modules/quotes/quote.service');
const Request = require('../modules/requests/request.model');
const { createAccount } = require('../modules/users/user.service');

let server;
before(async () => {
  await startDb();
  server = app.listen(0);
});
after(async () => {
  server.close();
  await stopDb();
});
beforeEach(clearDb);

function createRequest(home, reporter, fields) {
  return Request.create({
    code: 'FX-1', reportedBy: reporter._id, building: home.building._id, scope: 'flat', flat: home.flat._id,
    category: 'Electrical', priority: 'Low', title: 'Fan stopped', description: 'Bedroom fan', billTo: 'occupant', ...fields,
  });
}

async function createOtherManager() {
  const building = await Building.create({ name: 'Lake Tower', address: 'Gulshan', serviceCharge: 5000 });
  return addUser('other', 'manager', { building: building._id });
}

test('who lives in a building is only for its manager and the admin', async () => {
  const home = await createBuilding();
  const other = await createOtherManager();
  const vendor = await addUser('volt', 'vendor');

  const read = async (user) => {
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET);
    const url = `http://localhost:${server.address().port}/api/buildings/${home.building._id}/flats`;
    return (await fetch(url, { headers: { Authorization: `Bearer ${token}` } })).status;
  };
  assert.equal(await read(home.manager), 200);
  assert.equal(await read(home.admin), 200);
  assert.equal(await read(vendor), 403);
  assert.equal(await read(other), 403);
});

test('a new owner account cannot take over a flat in the middle of a repair', async () => {
  const home = await createBuilding();
  const tenant = await addUser('rahim', 'resident');
  await Flat.updateOne({ _id: home.flat._id }, { occupant: tenant._id });
  await createRequest(home, tenant, { status: 'Approved' });

  const form = { name: 'Nusrat', email: 'nusrat@test.com', password: 'Pass@1234', role: 'owner', flat: home.flat._id };
  await assert.rejects(createAccount(home.manager, form), { statusCode: 409 });
});

test('a repair bill waiting for the next monthly bill is due when the tenant moves out', async () => {
  const home = await createBuilding();
  const tenant = await addUser('rahim', 'resident');
  await Flat.updateOne({ _id: home.flat._id }, { occupant: tenant._id });
  const request = await createRequest(home, tenant, { status: 'Completed' });
  await RepairBill.create({
    code: 'RB-1', request: request._id, quote: request._id, building: home.building._id, flat: home.flat._id,
    payer: tenant._id, amount: 700, status: 'Added',
  });

  await setOccupant(home.manager, home.building._id, home.flat._id, null);
  assert.equal((await RepairBill.findOne()).status, 'Unpaid');
  assert.deepEqual((await getHome(tenant)).owed, { bills: 1, amount: 700 });
});

test('a quote accepted and rejected at the same moment gets one answer', async () => {
  for (let i = 0; i < 5; i++) {
    await clearDb();
    const home = await createBuilding();
    const tenant = await addUser('rahim', 'resident');
    await Flat.updateOne({ _id: home.flat._id }, { occupant: tenant._id });
    const vendor = await addUser('volt', 'vendor');
    const technician = await addUser('sohel', 'technician', { vendor: vendor._id });
    const request = await createRequest(home, tenant, { status: 'Quote Pending', vendor: vendor._id, technician: technician._id });
    const quote = await Quote.create({
      code: 'QT-1', request: request._id, vendor: vendor._id, technician: technician._id, diagnosis: 'Motor',
      visitFee: 500, labour: 1000, parts: 500, offers: [{ by: technician._id, amount: 2000 }],
    });
    const results = await Promise.allSettled([acceptQuote(home.manager, quote._id), rejectQuote(home.manager, quote._id)]);
    assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  }
});

test('saving the same manager again keeps them linked', async () => {
  const { building, manager } = await createBuilding();
  await setManager(building._id, manager._id);
  assert.ok((await User.findById(manager._id)).building.equals(building._id));
  assert.ok((await Building.findById(building._id)).manager.equals(manager._id));
});
