// Member-4: the building fund. Money goes out here and nowhere else.

const AppError = require('../../shared/AppError');
const { REQUEST_STATUS } = require('../../shared/constants');
const Building = require('../buildings/building.model');
const { notify } = require('../notifications/notification.service');
const { taka } = require('../quotes/quote.service');
const OwnerEntry = require('../money/ownerEntry.model');
const Request = require('../requests/request.model');
const FundEntry = require('./fundEntry.model');
const { findAcceptedQuote, findExtras, addUp, vendorAmount } = require('./cost.service');

// Two payments sent at the same moment could both see the same balance and
// together spend more than the fund has. So payments run one after another.
let queue = Promise.resolve();
function oneAtATime(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

// everything the fund holds = the sum of all the building's entries
async function getBalance(buildingId) {
  const [row] = await FundEntry.aggregate([
    { $match: { building: buildingId } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  return row ? row.total : 0;
}

// the rent held for the owners of the flats
async function getOwed(buildingId) {
  const [row] = await OwnerEntry.aggregate([
    { $match: { building: buildingId } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  return row ? row.total : 0;
}

// total held, the part owed to owners, and the rest: what the building can spend
async function getMoney(buildingId) {
  const total = await getBalance(buildingId);
  const owed = await getOwed(buildingId);
  return { total, owed, balance: total - owed };
}

async function ensureEnough(buildingId, amount) {
  const { balance } = await getMoney(buildingId);
  if (amount > balance) {
    throw new AppError(409, `Not enough money in the fund: it can spend ${taka(balance)}, this needs ${taka(amount)}`);
  }
}

function buildingOf(manager) {
  if (!manager.building) throw new AppError(403, 'Your account is not linked to a building');
  return manager.building;
}

// completed jobs whose vendor is still waiting for money
async function listUnpaidJobs(buildingId) {
  const requests = await Request.find({
    building: buildingId,
    status: REQUEST_STATUS.COMPLETED,
    vendorPaid: { $ne: true },
  }).populate('vendor', 'name');

  const jobs = [];
  for (const request of requests) {
    if (!request.vendor) continue;
    const quote = await findAcceptedQuote({ _id: request._id, vendor: request.vendor._id });
    if (!quote) continue;
    const costs = addUp(quote, await findExtras(request, quote));
    jobs.push({
      _id: request._id,
      code: request.code,
      title: request.title,
      vendor: request.vendor.name,
      amount: vendorAmount(costs),
    });
  }
  return jobs;
}

// balance, history and the jobs waiting for payment
async function getFund(manager) {
  const buildingId = buildingOf(manager);
  const [building, money, entries, unpaidJobs] = await Promise.all([
    Building.findById(buildingId).select('name'),
    getMoney(buildingId),
    FundEntry.find({ building: buildingId })
      .sort({ at: -1 })
      .populate('by', 'name')
      .populate('vendor', 'name')
      .populate('request', 'code'),
    listUnpaidJobs(buildingId),
  ]);
  return { building, ...money, entries, unpaidJobs };
}

// any other building cost: guard salary, electricity, cleaning
function addExpense(manager, { name, details, amount }) {
  const buildingId = buildingOf(manager);
  return oneAtATime(async () => {
    await ensureEnough(buildingId, amount);
    return FundEntry.create({
      building: buildingId,
      amount: -amount,
      kind: 'expense',
      text: name,
      details,
      by: manager._id,
    });
  });
}

// pay the vendor of a completed job, once
function payVendor(manager, requestId) {
  return oneAtATime(async () => {
    const request = await Request.findById(requestId);
    if (!request) throw new AppError(404, 'Request not found');
    if (!request.building.equals(manager.building)) {
      throw new AppError(403, 'This request is not in your building');
    }
    if (request.status !== REQUEST_STATUS.COMPLETED) {
      throw new AppError(409, `The vendor is paid after the job is ${REQUEST_STATUS.COMPLETED}`);
    }
    if (request.vendorPaid) throw new AppError(409, 'The vendor is already paid for this job');

    const quote = await findAcceptedQuote(request);
    if (!quote) throw new AppError(409, 'This job has no accepted quote');

    const amount = vendorAmount(addUp(quote, await findExtras(request, quote)));
    await ensureEnough(request.building, amount);

    const entry = await FundEntry.create({
      building: request.building,
      amount: -amount,
      kind: 'vendorPayment',
      text: `Vendor payment for ${request.code}`,
      request: request._id,
      vendor: request.vendor,
      by: manager._id,
    });
    // updateOne writes only this field
    await Request.updateOne({ _id: request._id }, { vendorPaid: true });

    await notify(request.vendor, `${request.code}: you were paid ${taka(amount)}.`, request._id);
    return entry;
  });
}

// the vendor's payment history
function listVendorPayments(vendor) {
  return FundEntry.find({ vendor: vendor._id, kind: 'vendorPayment' })
    .sort({ at: -1 })
    .populate('request', 'code title');
}

module.exports = { oneAtATime, buildingOf, getBalance, getMoney, listUnpaidJobs, getFund, addExpense, payVendor, listVendorPayments };
