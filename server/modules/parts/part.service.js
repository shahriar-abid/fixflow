const AppError = require('../../shared/AppError');
const { nextNumber } = require('../../shared/counter.model');
const Part = require('./part.model');

function managerBuilding(user) {
  if (!user.building) throw new AppError(403, 'Your account is not linked to a building');
  return user.building;
}

function listParts(user) {
  return Part.find({ building: managerBuilding(user) }).select('-movements').sort('name');
}

async function getPart(user, id) {
  const part = await Part.findOne({ _id: id, building: managerBuilding(user) }).populate('movements.by', 'name');
  if (!part) throw new AppError(404, 'Part not found');
  return part;
}

async function createPart(user, fields) {
  const building = managerBuilding(user);
  const number = await nextNumber('part');
  const movements = fields.stock
    ? [{ action: 'Receive', change: fields.stock, reason: 'Opening stock', by: user._id }]
    : [];
  return Part.create({ ...fields, building, partId: `P-${1000 + number}`, movements });
}

async function updatePart(user, id, fields) {
  const part = await Part.findOneAndUpdate(
    { _id: id, building: managerBuilding(user) },
    { $set: fields },
    { returnDocument: 'after', runValidators: true }
  ).select('-movements');
  if (!part) throw new AppError(404, 'Part not found');
  return part;
}

async function recordStock(user, id, { action, quantity, previousStock, reason }) {
  const filter = { _id: id, building: managerBuilding(user) };
  let change = quantity;
  if (action === 'Consume') {
    filter.stock = { $gte: quantity };
    change = -quantity;
  } else if (action === 'Adjust') {
    // An adjustment is a physical count. Don't overwrite a newer movement.
    if (previousStock === undefined || !reason) throw new AppError(400, 'Include the previous stock and a reason');
    if (quantity === previousStock) throw new AppError(400, 'The counted quantity is unchanged');
    filter.stock = previousStock;
    change = quantity - previousStock;
  } else {
    filter.stock = { $lte: Number.MAX_SAFE_INTEGER - quantity };
  }

  // Check availability, change the balance and write history in one atomic update.
  const part = await Part.findOneAndUpdate(
    filter,
    { $inc: { stock: change }, $push: { movements: { action, change, reason, by: user._id } } },
    { returnDocument: 'after', runValidators: true }
  ).select('-movements');
  if (part) return part;

  const current = await Part.findOne({ _id: id, building: filter.building }).select('stock');
  if (!current) throw new AppError(404, 'Part not found');
  if (action === 'Consume') throw new AppError(409, `Insufficient stock. Available quantity is ${current.stock}.`);
  if (action === 'Adjust') throw new AppError(409, 'Stock changed. Check the latest quantity before adjusting.');
  throw new AppError(409, 'The resulting stock is too large');
}

module.exports = { listParts, getPart, createPart, updatePart, recordStock };
