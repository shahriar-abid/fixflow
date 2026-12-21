const AppError = require('../../shared/AppError');
const User = require('../auth/user.model');
const Building = require('../buildings/building.model');
const { checkNoOpenRequests } = require('../buildings/building.service');
const Flat = require('../buildings/flat.model');
const MonthlyBill = require('../money/monthlyBill.model');
const RepairBill = require('../money/repairBill.model');
const { getBalances } = require('../money/withdrawal.service');

// who may create which accounts
const CAN_CREATE = {
  admin: ['manager'],
  manager: ['resident', 'owner', 'vendor'],
  vendor: ['technician'],
};

function fieldError(field, message) {
  return new AppError(400, 'Validation failed', [{ field, message }]);
}

// creator is the logged-in user, data is the form
async function createAccount(creator, data) {
  const { name, email, phone, password, role } = data;

  if (!CAN_CREATE[creator.role].includes(role)) {
    throw new AppError(403, `Your role cannot create a ${role} account`);
  }
  if (await User.findOne({ email })) throw new AppError(409, 'This email is already registered');

  const fields = { name, email, phone, password, role };
  let building = null;
  let flat = null;

  // every check runs before the user is saved, so a failed link leaves no account behind
  if (role === 'manager') {
    if (!data.building) throw fieldError('building', 'Select the building this manager runs');
    building = await Building.findById(data.building);
    if (!building) throw new AppError(404, 'Building not found');
    if (building.manager) throw new AppError(409, 'This building already has a manager');
    fields.building = building._id;
  }

  if (role === 'resident' || role === 'owner') {
    if (!data.flat) throw fieldError('flat', 'Select a flat');
    flat = await Flat.findById(data.flat);
    if (!flat) throw new AppError(404, 'Flat not found');
    if (!flat.building.equals(creator.building)) throw new AppError(403, 'This flat is not in your building');
    if (role === 'resident' && flat.occupant) throw new AppError(409, 'Someone already lives in this flat');

    // a company-owned flat (owner = admin) can be given to an owner, any other flat is taken
    if (role === 'owner') {
      const currentOwner = await User.findById(flat.owner);
      if (currentOwner.role !== 'admin') throw new AppError(409, 'This flat already has an owner');
      await checkNoOpenRequests(flat);
    }
  }

  if (role === 'vendor') {
    if (!data.services || data.services.length === 0) throw fieldError('services', 'Select at least one service');
    fields.services = data.services;
  }

  if (role === 'technician') {
    fields.vendor = creator._id;
    fields.skills = data.skills || [];
  }

  const user = await User.create(fields);

  if (role === 'manager') {
    building.manager = user._id;
    await building.save();
  }
  if (role === 'resident') {
    flat.occupant = user._id;
    await flat.save();
  }
  if (role === 'owner') {
    flat.owner = user._id;
    await flat.save();
  }

  // read it again: create() returns the password hash, a query does not
  return User.findById(user._id);
}

// which accounts each role looks after on its People page
const LOOKS_AFTER = {
  admin: ['manager', 'resident', 'owner'],
  manager: ['resident', 'owner'],
};

// The accounts this user looks after, with the flat they live in and the flats they own.
// A manager gets the people of their own building, and people not linked to any flat.
async function listPeople(user) {
  const people = await User.find({ role: { $in: LOOKS_AFTER[user.role] } }).sort('name').populate('building', 'name');
  const flats = await Flat.find().sort('no').populate('building', 'name');

  const list = [];
  for (const person of people) {
    const data = person.toObject();
    data.livesIn = flats.find((flat) => flat.occupant && flat.occupant.equals(person._id)) || null;
    data.owns = flats.filter((flat) => flat.owner.equals(person._id));

    const links = data.livesIn ? [data.livesIn, ...data.owns] : data.owns;
    const inMyBuilding = links.some((flat) => flat.building._id.equals(user.building));
    if (user.role === 'admin' || links.length === 0 || inMyBuilding) list.push(data);
  }
  return list;
}

// an account is not switched off while it owes money or has rent to receive
async function checkNoOpenMoney(person) {
  const owes = (await MonthlyBill.exists({ payer: person._id, status: 'Unpaid' }))
    || (await RepairBill.exists({ payer: person._id, status: { $in: ['Unpaid', 'Added'] } }));
  if (owes) throw new AppError(409, `${person.name} still has an unpaid bill`);

  const balances = await getBalances(person._id);
  if (balances.some((row) => row.balance > 0)) throw new AppError(409, `${person.name} still has rent to withdraw`);
}

// switch an account off (it can no longer log in) or on again
async function setActive(user, id, isActive) {
  const person = await User.findById(id);
  if (!person) throw new AppError(404, 'Account not found');
  if (!LOOKS_AFTER[user.role].includes(person.role)) {
    throw new AppError(403, `Your role cannot change a ${person.role} account`);
  }

  if (!isActive) {
    const flat = await Flat.findOne({ $or: [{ occupant: person._id }, { owner: person._id }] });
    if (flat) throw new AppError(409, `${person.name} is still linked to flat ${flat.no}. Remove that link first.`);

    await checkNoOpenMoney(person);

    if (person.role === 'manager') {
      await Building.updateMany({ manager: person._id }, { manager: null });
      person.building = undefined;
    }
  }

  person.isActive = isActive;
  return person.save();
}

// the committee badge: a title like "Secretary", or empty to take it away
async function setCommittee(id, title) {
  const person = await User.findById(id);
  if (!person) throw new AppError(404, 'Account not found');
  if (title && (person.role === 'admin' || !(await Flat.exists({ owner: person._id })))) {
    throw new AppError(400, 'Only the owner of a flat can be on the committee');
  }
  person.committee = title || undefined;
  return person.save();
}

module.exports = { setCommittee, createAccount, listPeople, setActive, CAN_CREATE };
