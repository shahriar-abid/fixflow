const User = require('../auth/user.model');
const Request = require('../requests/request.model');

// Member-4
// Vendors and technicians are User accounts, so this module has no model.
// Accounts are created through POST /api/users.

// average stars of the rated requests that match the filter
async function ratingFor(filter) {
  const rated = await Request.find({ ...filter, 'rating.stars': { $gte: 1 } }).select('rating');
  if (rated.length === 0) return { average: null, count: 0 };

  let total = 0;
  for (const request of rated) {
    total += request.rating.stars;
  }
  // one decimal place, e.g. 4.3
  const average = Math.round((total / rated.length) * 10) / 10;
  return { average, count: rated.length };
}

async function techniciansOf(vendorId) {
  const technicians = await User.find({ role: 'technician', vendor: vendorId, isActive: true }).sort('name');

  const list = [];
  for (const technician of technicians) {
    const data = technician.toObject();
    data.rating = await ratingFor({ technician: technician._id });
    list.push(data);
  }
  return list;
}

// the manager's vendor directory
async function listVendors() {
  const vendors = await User.find({ role: 'vendor', isActive: true }).sort('name');

  const list = [];
  for (const vendor of vendors) {
    const data = vendor.toObject();
    // a vendor's rating is the average over all its technicians' rated repairs
    data.rating = await ratingFor({ vendor: vendor._id });
    data.technicians = await techniciansOf(vendor._id);
    list.push(data);
  }
  return list;
}

// a vendor's own technicians
function listMyTechnicians(vendor) {
  return techniciansOf(vendor._id);
}

module.exports = { listVendors, listMyTechnicians, ratingFor };
