// Who is involved in a request: the resident who reported it, the manager of
// its building, the assigned vendor and the assigned technician.

const Building = require('../buildings/building.model');

// request.reportedBy, vendor and technician must be plain ids (not populated)
async function involvedIds(request) {
  const ids = [request.reportedBy];

  const building = await Building.findById(request.building);
  if (building && building.manager) ids.push(building.manager);
  if (request.vendor) ids.push(request.vendor);
  if (request.technician) ids.push(request.technician);

  return ids;
}

async function isInvolved(user, request) {
  const ids = await involvedIds(request);
  return ids.some((id) => id.equals(user._id));
}

module.exports = { involvedIds, isInvolved };
