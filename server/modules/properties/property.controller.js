const propertyService = require('./property.service');

async function list(req, res) {
  const properties = await propertyService.listProperties();
  res.json({ success: true, data: properties });
}

async function listUnits(req, res) {
  const units = await propertyService.listUnits(req.params.id);
  res.json({ success: true, data: units });
}

module.exports = { list, listUnits };
