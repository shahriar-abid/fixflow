const { matchedData } = require('express-validator');
const service = require('./part.service');

async function list(req, res) {
  const parts = await service.listParts(req.user);
  res.json({ success: true, data: parts });
}

async function getOne(req, res) {
  const part = await service.getPart(req.user, req.params.id);
  res.json({ success: true, data: part });
}

async function create(req, res) {
  const part = await service.createPart(req.user, matchedData(req));
  res.status(201).json({ success: true, data: part, message: 'Part added' });
}

async function update(req, res) {
  const fields = matchedData(req, { locations: ['body'] });
  const part = await service.updatePart(req.user, req.params.id, fields);
  res.json({ success: true, data: part, message: 'Part updated' });
}

async function recordStock(req, res) {
  const part = await service.recordStock(req.user, req.params.id, matchedData(req));
  res.json({ success: true, data: part, message: 'Stock updated' });
}

module.exports = { list, getOne, create, update, recordStock };
