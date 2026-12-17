// small helpers to create the same people and flats in every test
const User = require('../modules/auth/user.model');
const Building = require('../modules/buildings/building.model');
const Flat = require('../modules/buildings/flat.model');

function addUser(name, role, fields = {}) {
  return User.create({ name, email: `${name}@test.com`, password: 'Pass@1234', role, ...fields });
}

// the company, one building with its manager, and one company-owned vacant flat
async function createBuilding() {
  const admin = await addUser('admin', 'admin');
  const building = await Building.create({ name: 'Green View', address: 'Dhanmondi', serviceCharge: 3500 });
  const manager = await addUser('manager', 'manager', { building: building._id });
  building.manager = manager._id;
  await building.save();
  const flat = await Flat.create({ building: building._id, no: '5B', floor: 5, owner: admin._id });
  return { admin, building, manager, flat };
}

module.exports = { addUser, createBuilding };
