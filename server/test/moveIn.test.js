const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

const { startDb, stopDb, clearDb } = require('./db');
const { addUser, createBuilding } = require('./people');
const Flat = require('../modules/buildings/flat.model');
const Asset = require('../modules/assets/asset.model');
const Notification = require('../modules/notifications/notification.model');
const { createAsset } = require('../modules/assets/asset.service');
const moveIn = require('../modules/moveIn/moveIn.service');

before(startDb);
after(stopDb);
beforeEach(clearDb);

// a flat with one AC, owned by Nusrat, where Rahim just moved in
async function createMove() {
  const home = await createBuilding();
  const owner = await addUser('nusrat', 'owner');
  const resident = await addUser('rahim', 'resident');
  await Flat.updateOne({ _id: home.flat._id }, { owner: owner._id, occupant: resident._id });
  const ac = await createAsset(home.manager, { name: 'Bedroom AC', type: 'AC', flat: home.flat._id });
  return { ...home, owner, resident, ac };
}

test('the resident marks every appliance once and the manager hears about it', async () => {
  const { manager, resident, ac } = await createMove();

  const before = await moveIn.getMine(resident);
  assert.equal(before.assets.length, 1);
  assert.equal(before.check, null);

  const check = await moveIn.submit(resident, { items: [{ asset: ac._id.toString(), condition: 'Not working' }], newItems: [] }, []);
  assert.equal(check.items[0].name, 'Bedroom AC');
  assert.equal(check.items[0].condition, 'Not working');
  assert.equal(await Notification.countDocuments({ to: manager._id }), 1);

  await assert.rejects(
    moveIn.submit(resident, { items: [{ asset: ac._id.toString(), condition: 'Working' }], newItems: [] }, []),
    { statusCode: 409 },
  );
});

test('an appliance left out, or one from another flat, is refused', async () => {
  const { manager, resident, ac } = await createMove();
  const lift = await createAsset(manager, { name: 'Lift', type: 'Lift' });

  await assert.rejects(moveIn.submit(resident, { items: [], newItems: [] }, []), { statusCode: 400 });
  await assert.rejects(moveIn.submit(resident, {
    items: [{ asset: ac._id.toString(), condition: 'Working' }, { asset: lift._id.toString(), condition: 'Working' }], newItems: [],
  }, []), { statusCode: 400 });
});

test('a found item becomes an asset of the flat only when the manager approves it, once', async () => {
  const { manager, resident, flat, ac } = await createMove();
  const check = await moveIn.submit(resident, {
    items: [{ asset: ac._id.toString(), condition: 'Working' }],
    newItems: [{ name: 'Kitchen hood', type: 'Appliance' }, { name: 'My own fan', type: 'Other' }],
  }, []);
  assert.equal(await Asset.countDocuments({ flat: flat._id }), 1);

  await moveIn.answerNewItem(manager, check._id, check.newItems[0]._id, 'Approved');
  await moveIn.answerNewItem(manager, check._id, check.newItems[1]._id, 'Rejected');
  assert.ok(await Asset.findOne({ flat: flat._id, name: 'Kitchen hood' }));
  assert.equal(await Asset.countDocuments({ flat: flat._id }), 2);

  await assert.rejects(moveIn.answerNewItem(manager, check._id, check.newItems[0]._id, 'Approved'), { statusCode: 409 });
});

test("the flat's manager and owner see the check, another owner does not", async () => {
  const { manager, owner, resident, flat, ac } = await createMove();
  await moveIn.submit(resident, { items: [{ asset: ac._id.toString(), condition: 'Working' }], newItems: [] }, []);
  const stranger = await addUser('stranger', 'owner');

  assert.equal((await moveIn.listForFlat(manager, flat._id)).length, 1);
  assert.equal((await moveIn.listForFlat(owner, flat._id)).length, 1);
  await assert.rejects(moveIn.listForFlat(stranger, flat._id), { statusCode: 403 });
});
