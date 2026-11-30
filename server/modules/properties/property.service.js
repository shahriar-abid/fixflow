const AppError = require('../../shared/AppError');
const Property = require('./property.model');
const Unit = require('./unit.model');

function listProperties() {
  return Property.find().sort('name');
}

async function listUnits(propertyId) {
  if (!(await Property.exists({ _id: propertyId }))) throw new AppError(404, 'Property not found');
  return Unit.find({ property: propertyId }).sort('unitNo');
}

// TODO (common work): createProperty, updateProperty, deleteProperty,
// createUnit, updateUnit, deleteUnit - admin only.

module.exports = { listProperties, listUnits };
