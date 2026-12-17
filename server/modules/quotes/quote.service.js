const AppError = require('../../shared/AppError');
const { REQUEST_STATUS } = require('../../shared/constants');
const { nextNumber } = require('../../shared/counter.model');
const User = require('../auth/user.model');
const Building = require('../buildings/building.model');
const Flat = require('../buildings/flat.model');
const RepairBill = require('../money/repairBill.model');
const { notify, notifyMany } = require('../notifications/notification.service');
const Request = require('../requests/request.model');
const { changeStatus } = require('../requests/request.status');
const Quote = require('./quote.model');

// "৳4,000"
function taka(amount) {
  return `৳${amount.toLocaleString('en-IN')}`;
}

// the current price is the last offer
function currentAmount(quote) {
  return quote.offers[quote.offers.length - 1].amount;
}

// Who answers the quote for this job: the building manager, or the payer
// when the request says handler = payer and the payer is a real person.
async function findHandlerId(request) {
  const building = await Building.findById(request.building);

  if (request.handler === 'payer' && request.scope === 'flat' && request.billTo !== 'fund') {
    const flat = await Flat.findById(request.flat);
    const payerId = request.billTo === 'owner' ? flat.owner : flat.occupant;
    if (payerId) {
      // a company-owned flat is paid by the admin account, the manager handles that
      const payer = await User.findById(payerId);
      if (payer.role !== 'admin') return payer._id;
    }
  }
  return building.manager;
}

function populateQuote(query) {
  return query
    .populate('request', 'code title status handler')
    .populate('vendor', 'name')
    .populate('technician', 'name')
    .populate('offers.by', 'name role');
}

// the quote and its request, only for the person handling the job
async function loadForHandler(user, quoteId) {
  const quote = await Quote.findById(quoteId);
  if (!quote) throw new AppError(404, 'Quote not found');

  const request = await Request.findById(quote.request);
  const handlerId = await findHandlerId(request);
  if (!handlerId || !handlerId.equals(user._id)) {
    throw new AppError(403, 'Only the person handling this job can answer the quote');
  }
  return { quote, request };
}

// requests waiting for this technician's quote
function listJobsToQuote(technician) {
  return Request.find({ technician: technician._id, status: REQUEST_STATUS.INSPECTION_SCHEDULED })
    .sort({ 'inspectionVisit.at': 1 })
    .populate('building', 'name')
    .populate('flat', 'no')
    .populate('reportedBy', 'name phone');
}

// the technician posts a quote after inspecting
async function createQuote(technician, data) {
  const request = await Request.findById(data.request);
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.technician || !request.technician.equals(technician._id)) {
    throw new AppError(403, 'This job is not assigned to you');
  }
  if (request.status !== REQUEST_STATUS.INSPECTION_SCHEDULED) {
    throw new AppError(409, `A quote can only be posted while the request is ${REQUEST_STATUS.INSPECTION_SCHEDULED}`);
  }

  const total = data.visitFee + data.labour + data.parts;
  // 1 -> QT-0001
  const number = await nextNumber('quote');

  const quote = await Quote.create({
    code: `QT-${String(number).padStart(4, '0')}`,
    request: request._id,
    vendor: technician.vendor,
    technician: technician._id,
    diagnosis: data.diagnosis,
    visitFee: data.visitFee,
    labour: data.labour,
    parts: data.parts,
    offers: [{ by: technician._id, amount: total, note: data.note }],
  });

  await changeStatus(request, REQUEST_STATUS.QUOTE_PENDING, technician._id, 'Quote posted');

  const handlerId = await findHandlerId(request);
  await notify(handlerId, `${request.code}: ${technician.name} posted a quote of ${taka(total)}.`, request._id);

  return populateQuote(Quote.findById(quote._id));
}

// which requests' quotes this user may see in their list
async function requestFilterFor(user) {
  if (user.role === 'manager') return { building: user.building };
  if (user.role === 'owner') {
    const flats = await Flat.find({ owner: user._id }).select('_id');
    return { flat: { $in: flats.map((flat) => flat._id) } };
  }
  // resident
  return { reportedBy: user._id };
}

async function listQuotes(user) {
  let filter;
  if (user.role === 'technician') {
    filter = { technician: user._id };
  } else if (user.role === 'vendor') {
    filter = { vendor: user._id };
  } else {
    const requests = await Request.find(await requestFilterFor(user)).select('_id');
    filter = { request: { $in: requests.map((request) => request._id) } };
  }

  return populateQuote(Quote.find(filter).sort({ createdAt: -1 }));
}

// every quote of one job, oldest first, for the side by side view
async function listRequestQuotes(user, requestId) {
  const request = await Request.findById(requestId)
    .populate('building', 'name manager')
    .populate('flat', 'no owner')
    .populate('reportedBy', 'name');
  if (!request) throw new AppError(404, 'Request not found');

  const handlerId = await findHandlerId(request);
  const isHandler = Boolean(handlerId) && handlerId.equals(user._id);
  const isManager = user.role === 'manager' && request.building._id.equals(user.building);
  const isReporter = request.reportedBy._id.equals(user._id);
  const isFlatOwner = Boolean(request.flat) && request.flat.owner.equals(user._id);

  let filter = { request: request._id };
  if (!isHandler && !isManager && !isReporter && !isFlatOwner) {
    // a vendor or technician sees only their own quotes, not the other vendors' prices
    if (user.role === 'vendor') filter.vendor = user._id;
    else if (user.role === 'technician') filter.technician = user._id;
    else throw new AppError(403, 'You cannot see the quotes of this request');
  }

  const quotes = await populateQuote(Quote.find(filter).sort({ createdAt: 1 }));
  // the manager can take over a job that the payer is handling
  const canTakeOver = isManager && !isHandler;
  return { request, quotes, canDecide: isHandler, canTakeOver };
}

// the manager takes the negotiation over from the payer
async function takeOver(user, requestId) {
  const request = await Request.findById(requestId);
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.building.equals(user.building)) throw new AppError(403, 'This request is not in your building');

  // read the payer before the change, to tell them
  const payerId = await findHandlerId(request);
  if (payerId.equals(user._id)) throw new AppError(409, 'You are already handling this job');

  request.handler = 'manager';
  await request.save();
  await notify(payerId, `${request.code}: the manager has taken over the quote for this job.`, request._id);

  return request;
}

// Saves the change only if nobody answered or changed the price since the quote was read
async function changeQuote(quote, change) {
  const updated = await Quote.findOneAndUpdate(
    { _id: quote._id, status: quote.status, offers: { $size: quote.offers.length } },
    change,
    { returnDocument: 'after' }
  );
  if (!updated) throw new AppError(409, 'This quote just changed. Refresh the page.');
  return updated;
}

async function acceptQuote(user, quoteId) {
  const { quote, request } = await loadForHandler(user, quoteId);

  // Pending = the vendor's price is on the table. Countered = waiting for the vendor.
  if (quote.status !== 'Pending') {
    throw new AppError(409, `Only a Pending quote can be accepted, this one is ${quote.status}`);
  }

  await changeQuote(quote, { status: 'Accepted' });

  const amount = taka(currentAmount(quote));
  await changeStatus(request, REQUEST_STATUS.REPAIR_SCHEDULED, user._id, `Quote accepted at ${amount}`);
  await notifyMany([quote.vendor, quote.technician], `${request.code}: your quote was accepted at ${amount}.`, request._id);

  return populateQuote(Quote.findById(quote._id));
}

// The vendor did visit, so the payer of the job pays the visit fee of a rejected quote.
// A common-area job is paid by the building, so nobody gets a bill.
async function billVisitFee(request, quote) {
  if (quote.visitFee === 0 || request.scope !== 'flat' || request.billTo === 'fund') return;

  const flat = await Flat.findById(request.flat);
  const payer = request.billTo === 'owner' ? flat.owner : flat.occupant;
  if (!payer) return;

  const number = await nextNumber('repairBill');
  await RepairBill.create({
    code: `RB-${String(number).padStart(4, '0')}`,
    kind: 'visitFee',
    request: request._id,
    quote: quote._id,
    building: request.building,
    flat: flat._id,
    payer,
    amount: quote.visitFee,
  });
  await notify(payer, `${request.code}: the quote was rejected, but the visit costs ${taka(quote.visitFee)}. You can pay it under My money.`);
}

async function rejectQuote(user, quoteId, note) {
  const { quote, request } = await loadForHandler(user, quoteId);

  if (quote.status !== 'Pending' && quote.status !== 'Countered') {
    throw new AppError(409, 'This quote is already answered');
  }
  // visitFeePaid false = the vendor is still waiting for the visit fee
  await changeQuote(quote, { status: 'Rejected', visitFeePaid: false });

  // back to the manager, who asks another vendor: this vendor is off the job.
  // changeStatus saves these two with the new status.
  request.vendor = null;
  request.technician = null;
  await changeStatus(request, REQUEST_STATUS.APPROVED, user._id, note || `Quote ${quote.code} rejected`);
  await notifyMany([quote.vendor, quote.technician], `${request.code}: your quote was rejected.${quote.visitFee > 0 ? ` You still get the visit fee of ${taka(quote.visitFee)}.` : ''}`, request._id);

  const building = await Building.findById(request.building);
  if (building.manager && !building.manager.equals(user._id)) {
    await notify(building.manager, `${request.code}: ${user.name} rejected the quote. Request another vendor.`, request._id);
  }
  await billVisitFee(request, quote);

  return populateQuote(Quote.findById(quote._id));
}

async function counterQuote(user, quoteId, { amount, note }) {
  const { quote, request } = await loadForHandler(user, quoteId);

  if (quote.status !== 'Pending') {
    throw new AppError(409, `You can counter-offer only a Pending quote, this one is ${quote.status}`);
  }

  await changeQuote(quote, { status: 'Countered', $push: { offers: { by: user._id, amount, note } } });

  await notifyMany([quote.vendor, quote.technician], `${request.code}: ${user.name} counter-offered ${taka(amount)}.`, request._id);

  return populateQuote(Quote.findById(quote._id));
}

// the vendor or its technician puts a new price on the table
async function reviseQuote(user, quoteId, { amount, note }) {
  const quote = await Quote.findById(quoteId);
  if (!quote) throw new AppError(404, 'Quote not found');
  if (!quote.vendor.equals(user._id) && !quote.technician.equals(user._id)) {
    throw new AppError(403, 'This is not your quote');
  }
  if (quote.status !== 'Pending' && quote.status !== 'Countered') {
    throw new AppError(409, `This quote is already ${quote.status}`);
  }

  await changeQuote(quote, { status: 'Pending', $push: { offers: { by: user._id, amount, note } } });

  const request = await Request.findById(quote.request);
  const handlerId = await findHandlerId(request);
  await notify(handlerId, `${request.code}: ${user.name} revised the quote to ${taka(amount)}.`, request._id);

  return populateQuote(Quote.findById(quote._id));
}

module.exports = {
  findHandlerId,
  currentAmount,
  taka,
  listJobsToQuote,
  createQuote,
  listQuotes,
  listRequestQuotes,
  takeOver,
  acceptQuote,
  rejectQuote,
  counterQuote,
  reviseQuote,
};
