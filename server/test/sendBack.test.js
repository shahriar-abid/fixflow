const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { startDb, stopDb, clearDb } = require('./db');
const User = require('../modules/auth/user.model');
const Building = require('../modules/buildings/building.model');
const Quote = require('../modules/quotes/quote.model');
const FundEntry = require('../modules/costs/fundEntry.model');
const Request = require('../modules/requests/request.model');
const { sendBack } = require('../modules/requests/request.service');
const { payVendor } = require('../modules/costs/fund.service');

before(startDb);
after(stopDb);
beforeEach(clearDb);

function addUser(name, fields) {
  return User.create({ name, email: `${name}@test.com`, password: 'Pass@1234', ...fields });
}

// a job that was finished and paid, then reopened by the resident
async function createReopenedJob() {
  const building = await Building.create({ name: 'Green View', address: 'Dhanmondi' });
  const manager = await addUser('manager', { role: 'manager', building: building._id });
  const resident = await addUser('resident', { role: 'resident' });
  const vendor = await addUser('vendor', { role: 'vendor' });
  const technician = await addUser('technician', { role: 'technician', vendor: vendor._id });
  const request = await Request.create({
    code: 'FX-1',
    reportedBy: resident._id,
    building: building._id,
    scope: 'common',
    area: 'Lift',
    category: 'Lift',
    priority: 'High',
    title: 'Lift stuck',
    description: 'The lift stops between floors',
    billTo: 'fund',
    status: 'Reopened',
    vendor: vendor._id,
    vendorPaid: true,
  });
  return { building, manager, vendor, technician, request };
}

test('sendBack clears vendorPaid so the redo can be paid', async () => {
  const { manager, request } = await createReopenedJob();

  await sendBack(manager, request._id, 'Redo');

  const saved = await Request.findById(request._id);
  assert.equal(saved.status, 'Approved');
  assert.equal(saved.vendorPaid, false);
});

test('the manager can pay the vendor again when the redo is completed', async () => {
  const { building, manager, vendor, technician, request } = await createReopenedJob();
  await FundEntry.create({
    building: building._id, amount: 10000, kind: 'openingBalance', text: 'Opening balance', by: manager._id,
  });

  await sendBack(manager, request._id, 'Redo');

  // the redo: a new accepted quote, and the job is finished again
  await Quote.create({
    code: 'QT-2', request: request._id, vendor: vendor._id, technician: technician._id,
    diagnosis: 'Door sensor', visitFee: 500, labour: 1000, parts: 500, status: 'Accepted',
    offers: [{ by: technician._id, amount: 2000 }],
  });
  await Request.updateOne({ _id: request._id }, { status: 'Completed' });

  const payment = await payVendor(manager, request._id);
  assert.equal(payment.amount, -2000);
});
