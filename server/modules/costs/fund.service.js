// Member-4: the building fund. Money goes out here and nowhere else.

const AppError = require('../../shared/AppError');
const { REQUEST_STATUS } = require('../../shared/constants');
const Building = require('../buildings/building.model');
const { notify } = require('../notifications/notification.service');
const { taka } = require('../quotes/quote.service');
const OwnerEntry = require('../money/ownerEntry.model');
const Quote = require('../quotes/quote.model');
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

// rejected quotes whose vendor is still waiting for the visit fee
async function listUnpaidVisitFees(buildingId) {
  const quotes = await Quote.find({ status: 'Rejected', visitFeePaid: false, visitFee: { $gt: 0 } })
    .populate({ path: 'request', match: { building: buildingId }, select: 'code title' })
    .populate('vendor', 'name');

  // request is null when the quote belongs to another building
  return quotes.filter((quote) => quote.request).map((quote) => ({
    _id: quote._id,
    request: quote.request._id,
    code: quote.request.code,
    title: quote.request.title,
    vendor: quote.vendor.name,
    amount: quote.visitFee,
  }));
}

// balance, history and the payments that are waiting
async function getFund(manager) {
  const buildingId = buildingOf(manager);
  const [building, money, entries, unpaidJobs, unpaidVisitFees] = await Promise.all([
    Building.findById(buildingId).select('name'),
    getMoney(buildingId),
    FundEntry.find({ building: buildingId })
      .sort({ at: -1 })
      .populate('by', 'name')
      .populate('vendor', 'name')
      .populate('request', 'code'),
    listUnpaidJobs(buildingId),
    listUnpaidVisitFees(buildingId),
  ]);
  return { building, ...money, entries, unpaidJobs, unpaidVisitFees };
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

// pay the vendor the visit fee of a rejected quote, once
function payVisitFee(manager, quoteId) {
  return oneAtATime(async () => {
    const quote = await Quote.findById(quoteId).populate('request', 'code building');
    if (!quote) throw new AppError(404, 'Quote not found');
    if (!quote.request.building.equals(buildingOf(manager))) {
      throw new AppError(403, 'This quote is not in your building');
    }
    if (quote.status !== 'Rejected' || quote.visitFeePaid !== false || quote.visitFee === 0) {
      throw new AppError(409, 'There is no visit fee to pay for this quote');
    }
    await ensureEnough(quote.request.building, quote.visitFee);

    const entry = await FundEntry.create({
      building: quote.request.building,
      amount: -quote.visitFee,
      kind: 'visitFee',
      text: `Visit fee for ${quote.request.code}`,
      request: quote.request._id,
      vendor: quote.vendor,
      by: manager._id,
    });
    await Quote.updateOne({ _id: quote._id }, { visitFeePaid: true });

    await notify(quote.vendor, `${quote.request.code}: you were paid the visit fee of ${taka(quote.visitFee)}.`, quote.request._id);
    return entry;
  });
}

// the vendor's payment history
function listVendorPayments(vendor) {
  return FundEntry.find({ vendor: vendor._id, kind: { $in: ['vendorPayment', 'visitFee'] } })
    .sort({ at: -1 })
    .populate('request', 'code title');
}

module.exports = {
  oneAtATime, buildingOf, getBalance, getMoney, listUnpaidJobs, listUnpaidVisitFees, getFund, addExpense, payVendor, payVisitFee, listVendorPayments,
};
