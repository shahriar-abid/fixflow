const assetService = require('./asset.service');

const { runManualCheck } = require('../../email_api');

async function maintenanceCheck(req, res) {
  const data = await runManualCheck(req.user);
  res.json({ success: true, data });
}

async function history(req, res) {
  const data = await assetService.maintenanceHistory(req.user, req.params.id);
  res.json({ success: true, data });
}

// GET /api/assets
async function list(req, res) {
  const assets = await assetService.listAssets(req.user);
  res.json({ success: true, data: assets });
}

// GET /api/assets/suppliers
async function listSuppliers(req, res) {
  const suppliers = await assetService.listSuppliers();
  res.json({ success: true, data: suppliers });
}

// GET /api/assets/:id
async function getOne(req, res) {
  const asset = await assetService.getAsset(req.user, req.params.id);
  res.json({ success: true, data: asset });
}

// POST /api/assets
async function create(req, res) {
  const asset = await assetService.createAsset(req.user, req.body);
  res.status(201).json({ success: true, data: asset, message: 'Asset added' });
}

// PATCH /api/assets/:id
async function update(req, res) {
  const asset = await assetService.updateAsset(req.user, req.params.id, req.body);
  res.json({ success: true, data: asset, message: 'Asset updated' });
}

// PATCH /api/assets/:id/retire
async function retire(req, res) {
  const asset = await assetService.retireAsset(req.user, req.params.id);
  res.json({ success: true, data: asset, message: 'Asset retired' });
}

// DELETE /api/assets/:id
async function remove(req, res) {
  await assetService.deleteAsset(req.user, req.params.id);
  res.json({ success: true, message: 'Asset deleted' });
}

module.exports = { history, maintenanceCheck, list, listSuppliers, getOne, create, update, retire, remove };
