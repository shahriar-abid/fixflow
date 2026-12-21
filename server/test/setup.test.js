const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { startDb, stopDb, clearDb } = require('./db');
const { addUser, createBuilding } = require('./people');
const User = require('../modules/auth/user.model');
const Building = require('../modules/buildings/building.model');
const Flat = require('../modules/buildings/flat.model');
const Request = require('../modules/requests/request.model');
const buildings = require('../modules/buildings/building.service');
const users = require('../modules/users/user.service');

before(startDb);
after(stopDb);
beforeEach(clearDb);

function addRequest(fields) {
  return Request.create({
    code: 'FX-1', scope: 'flat', category: 'Plumbing', priority: 'Low',
    title: 'Tap leaks', description: 'Kitchen tap', billTo: 'occupant', ...fields,
  });
}

test('the admin adds a building and gives it a manager, who leaves the old one', async () => {
  const { building, manager } = await createBuilding();
  const tower = await buildings.createBuilding({ name: 'Lake Tower', address: 'Gulshan', serviceCharge: 5000 });

  await buildings.setManager(tower._id, manager._id);

  assert.ok((await Building.findById(tower._id)).manager.equals(manager._id));
  assert.equal((await Building.findById(building._id)).manager, null);
  assert.ok((await User.findById(manager._id)).building.equals(tower._id));
});

test('a new manager replaces the old one, who is left without a building', async () => {
  const { building, manager } = await createBuilding();
  const other = await addUser('other', 'manager');

  await buildings.setManager(building._id, other._id);

  assert.ok((await Building.findById(building._id)).manager.equals(other._id));
  assert.equal((await User.findById(manager._id)).building, undefined);
});

test('a new flat belongs to the company and its number is unique in the building', async () => {
  const { admin, building, manager } = await createBuilding();

  const flat = await buildings.createFlat(manager, building._id, { no: '6A', floor: 6 });
  assert.ok(flat.owner.equals(admin._id));
  assert.equal(flat.occupant, null);

  await assert.rejects(buildings.createFlat(manager, building._id, { no: '6A', floor: 6 }), { statusCode: 409 });
});

test('a manager cannot change flats of another building', async () => {
  const { manager } = await createBuilding();
  const tower = await Building.create({ name: 'Lake Tower', address: 'Gulshan' });

  await assert.rejects(buildings.createFlat(manager, tower._id, { no: '1A', floor: 1 }), { statusCode: 403 });
});

test('a resident moves in once: not into a second flat, and not into a taken flat', async () => {
  const { building, manager, flat } = await createBuilding();
  const second = await buildings.createFlat(manager, building._id, { no: '6A', floor: 6 });
  const rahim = await addUser('rahim', 'resident');
  const tania = await addUser('tania', 'resident');

  await buildings.setOccupant(manager, building._id, flat._id, rahim._id);
  assert.ok((await Flat.findById(flat._id)).occupant.equals(rahim._id));

  await assert.rejects(buildings.setOccupant(manager, building._id, second._id, rahim._id), { statusCode: 409 });
  await assert.rejects(buildings.setOccupant(manager, building._id, flat._id, tania._id), { statusCode: 409 });
});

test('a resident cannot move out while a repair in the flat is not finished', async () => {
  const { building, manager, flat } = await createBuilding();
  const rahim = await addUser('rahim', 'resident');
  await buildings.setOccupant(manager, building._id, flat._id, rahim._id);
  const request = await addRequest({ reportedBy: rahim._id, building: building._id, flat: flat._id, status: 'In Progress' });

  await assert.rejects(buildings.setOccupant(manager, building._id, flat._id, null), { statusCode: 409 });

  await Request.updateOne({ _id: request._id }, { status: 'Completed' });
  await buildings.setOccupant(manager, building._id, flat._id, null);
  assert.equal((await Flat.findById(flat._id)).occupant, null);
});

test('a flat can go to an owner and back to the company, but not to a vendor', async () => {
  const { admin, building, manager, flat } = await createBuilding();
  const nusrat = await addUser('nusrat', 'owner');
  const vendor = await addUser('volt', 'vendor');

  await buildings.setOwner(manager, building._id, flat._id, nusrat._id);
  assert.ok((await Flat.findById(flat._id)).owner.equals(nusrat._id));

  await assert.rejects(buildings.setOwner(manager, building._id, flat._id, vendor._id), { statusCode: 400 });

  await buildings.setOwner(manager, building._id, flat._id, null);
  assert.ok((await Flat.findById(flat._id)).owner.equals(admin._id));
});

test('a manager sees the people of their building and people without a flat, not other buildings', async () => {
  const { admin, building, manager, flat } = await createBuilding();
  const rahim = await addUser('rahim', 'resident');
  const away = await addUser('away', 'resident');
  await addUser('free', 'resident');
  await addUser('volt', 'vendor');
  await buildings.setOccupant(manager, building._id, flat._id, rahim._id);
  const tower = await Building.create({ name: 'Lake Tower', address: 'Gulshan' });
  await Flat.create({ building: tower._id, no: '1A', owner: admin._id, occupant: away._id });

  const people = await users.listPeople(manager);

  assert.deepEqual(people.map((person) => person.name), ['free', 'rahim']);
  assert.equal(people[1].livesIn.no, '5B');
});

test('an account linked to a flat cannot be deactivated, others can', async () => {
  const { building, manager, flat } = await createBuilding();
  const rahim = await addUser('rahim', 'resident');
  await buildings.setOccupant(manager, building._id, flat._id, rahim._id);
  await assert.rejects(users.setActive(manager, rahim._id, false), { statusCode: 409 });

  await buildings.setOccupant(manager, building._id, flat._id, null);
  await users.setActive(manager, rahim._id, false);
  assert.equal((await User.findById(rahim._id)).isActive, false);

  await assert.rejects(buildings.setOccupant(manager, building._id, flat._id, rahim._id), { statusCode: 400 });
});

test('a manager cannot deactivate a vendor or another manager', async () => {
  const { manager } = await createBuilding();
  const vendor = await addUser('volt', 'vendor');
  const other = await addUser('other', 'manager');
  await assert.rejects(users.setActive(manager, vendor._id, false), { statusCode: 403 });
  await assert.rejects(users.setActive(manager, other._id, false), { statusCode: 403 });
});

test('the admin deactivates a manager and the building has no manager', async () => {
  const { admin, building, manager } = await createBuilding();
  await users.setActive(admin, manager._id, false);
  assert.equal((await Building.findById(building._id)).manager, null);
  assert.equal((await User.findById(manager._id)).building, undefined);
});
