const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

// like the live site: production, with the demo features switched on
process.env.NODE_ENV = 'production';
process.env.DEMO_MODE = 'true';
process.env.RESEND_API_KEY = 'test-key';
process.env.RESEND_TEST_TO = 'inbox@example.com';

const { startDb, stopDb } = require('./db');
const { isDemoMode } = require('../shared/demoMode');
const User = require('../modules/auth/user.model');
const Building = require('../modules/buildings/building.model');
const Part = require('../modules/parts/part.model');
const { runManualCheck } = require('../email_api');
const Request = require('../modules/requests/request.model');
const Quote = require('../modules/quotes/quote.model');
const workProgress = require('../modules/dispatch/workProgress.service');
const inspections = require('../modules/inspections/inspection.service');

const realFetch = global.fetch;
before(startDb);
after(async () => {
  global.fetch = realFetch;
  await stopDb();
});

test('demo mode is on in development, or when DEMO_MODE is true', () => {
  assert.equal(isDemoMode({ NODE_ENV: 'development' }), true);
  assert.equal(isDemoMode({ NODE_ENV: 'production', DEMO_MODE: 'true' }), true);
  assert.equal(isDemoMode({ NODE_ENV: 'production' }), false);
  assert.equal(isDemoMode({ NODE_ENV: 'production', DEMO_MODE: 'false' }), false);
});

test('Demo Weather is on in production with DEMO_MODE', () => {
  assert.equal(inspections.demoEnabled, true);
});

test("the demo manager's report goes to RESEND_TEST_TO", async () => {
  const building = await Building.create({ name: 'Green View', address: 'Dhanmondi' });
  const manager = await User.create({
    name: 'Farhana', email: 'farhana@fixflow.test', password: 'Pass@1234', role: 'manager', building: building._id,
  });
  // low stock, so the report is not empty
  await Part.create({ building: building._id, partId: 'PRT-1', name: 'Fuse', stock: 0, minStock: 5, unitCost: 20 });

  // no real email: keep what would have been sent
  let sent;
  global.fetch = async (url, options) => {
    sent = JSON.parse(options.body);
    return { ok: true, json: async () => ({ id: 'email-1' }) };
  };

  const result = await runManualCheck(manager);
  assert.equal(result.email, 'sent');
  assert.deepEqual(sent.to, ['inbox@example.com']);
});

test('a technician can start a repair before its visit time', async () => {
  const building = await Building.create({ name: 'Lake Tower', address: 'Gulshan' });
  const resident = await User.create({ name: 'Rahim', email: 'rahim@test.com', password: 'Pass@1234', role: 'resident' });
  const vendor = await User.create({ name: 'Volt', email: 'volt@test.com', password: 'Pass@1234', role: 'vendor' });
  const technician = await User.create({ name: 'Sohel', email: 'sohel@test.com', password: 'Pass@1234', role: 'technician', vendor: vendor._id });
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const request = await Request.create({
    code: 'FX-1', reportedBy: resident._id, building: building._id, scope: 'common', area: 'Lift', category: 'Lift',
    priority: 'High', title: 'Lift stuck', description: 'Stops between floors', billTo: 'fund',
    status: 'Repair Scheduled', vendor: vendor._id, technician: technician._id, repairVisit: { at: tomorrow },
  });
  await Quote.create({
    code: 'QT-1', request: request._id, vendor: vendor._id, technician: technician._id, diagnosis: 'Door sensor',
    visitFee: 500, labour: 1000, parts: 500, status: 'Accepted', offers: [{ by: technician._id, amount: 2000 }],
  });

  await workProgress.updateWork(technician, request._id, 'start', { version: 0 });

  const saved = await Request.findById(request._id);
  assert.equal(saved.status, 'In Progress');
});
