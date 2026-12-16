const vendorService = require('./vendor.service');

// GET /api/vendors
async function list(req, res) {
  const vendors = await vendorService.listVendors();
  res.json({ success: true, data: vendors });
}

// GET /api/vendors/technicians
async function listMyTechnicians(req, res) {
  const technicians = await vendorService.listMyTechnicians(req.user);
  res.json({ success: true, data: technicians });
}

module.exports = { list, listMyTechnicians };
