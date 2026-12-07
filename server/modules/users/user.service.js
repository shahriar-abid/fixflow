const AppError = require('../../shared/AppError');
const User = require('../auth/user.model');
const Building = require('../buildings/building.model');
const Flat = require('../buildings/flat.model');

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

module.exports = { createAccount, CAN_CREATE };
