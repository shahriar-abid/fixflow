// Member-4: estimated cost, actual cost and extra-cost approval

const AppError = require('../../shared/AppError');
const { REQUEST_STATUS } = require('../../shared/constants');
const Flat = require('../buildings/flat.model');
const RepairBill = require('../money/repairBill.model');
const { notify, notifyMany } = require('../notifications/notification.service');
const Quote = require('../quotes/quote.model');
const { findHandlerId, currentAmount, taka } = require('../quotes/quote.service');
const Request = require('../requests/request.model');
const ExtraCost = require('./extraCost.model');

// the accepted quote of the vendor now on the job, or null
function findAcceptedQuote(request) {
  if (!request.vendor) return null;
  return Quote.findOne({ request: request._id, vendor: request.vendor, status: 'Accepted' })
    .sort({ createdAt: -1 });
}

// extra costs asked under this quote (not under an earlier vendor's)
function findExtras(request, quote) {
  if (!quote) return [];
  return ExtraCost.find({ request: request._id, createdAt: { $gte: quote.createdAt } })
    .sort({ createdAt: 1 })
    .populate('requestedBy', 'name')
    .populate('decidedBy', 'name');
}

// estimated = the accepted quote, actual = estimated + approved extras
function addUp(quote, extras) {
  if (!quote) return { estimated: null, approvedExtra: 0, actual: null };

  const estimated = currentAmount(quote);
  const approvedExtra = extras
    .filter((extra) => extra.status === 'Approved')
    .reduce((sum, extra) => sum + extra.amount, 0);

  return { estimated, approvedExtra, actual: estimated + approvedExtra };
}

// the vendor gets the final bill: the accepted quote plus the approved extras
function vendorAmount(costs) {
  return costs.actual;
}

// which jobs show up in this user's list
async function jobFilterFor(user) {
  if (user.role === 'manager') return { building: user.building };
  if (user.role === 'vendor') return { vendor: user._id };
  if (user.role === 'technician') return { technician: user._id };
  if (user.role === 'owner') {
    const flats = await Flat.find({ owner: user._id }).select('_id');
    return { flat: { $in: flats.map((flat) => flat._id) } };
  }
  // resident
  return { reportedBy: user._id };
}

// every job that has an accepted quote, with its two costs
async function listJobs(user) {
  const requests = await Request.find(await jobFilterFor(user)).sort({ createdAt: -1 });

  const jobs = [];
  for (const request of requests) {
    const quote = await findAcceptedQuote(request);
    if (!quote) continue;
    const extras = await findExtras(request, quote);

    jobs.push({
      _id: request._id,
      code: request.code,
      title: request.title,
      status: request.status,
      vendorPaid: request.vendorPaid,
      pendingExtras: extras.filter((extra) => extra.status === 'Pending').length,
      ...addUp(quote, extras),
    });
  }
  return jobs;
}

// may this user see what the job costs?
async function canSee(user, request) {
  if (user.role === 'manager') return request.building.equals(user.building);
  if (user.role === 'vendor') return Boolean(request.vendor) && request.vendor.equals(user._id);
  if (user.role === 'technician') return Boolean(request.technician) && request.technician.equals(user._id);

  // resident or owner: who reported it, owns the flat, or handles the job
  if (request.reportedBy.equals(user._id)) return true;
  if (user.role === 'owner' && request.flat) {
    const flat = await Flat.findById(request.flat);
    if (flat && flat.owner.equals(user._id)) return true;
  }
  const handlerId = await findHandlerId(request);
  return Boolean(handlerId) && handlerId.equals(user._id);
}

// everything the job cost page needs
async function getJobCost(user, requestId) {
  const request = await Request.findById(requestId);
  if (!request) throw new AppError(404, 'Request not found');
  if (!(await canSee(user, request))) throw new AppError(403, 'You cannot see the costs of this job');

  const quote = await findAcceptedQuote(request);
  const extras = await findExtras(request, quote);
  const handlerId = await findHandlerId(request);

  const isTechnician = Boolean(request.technician) && request.technician.equals(user._id);
  const isHandler = Boolean(handlerId) && handlerId.equals(user._id);
  const isManager = user.role === 'manager';
  const hasPending = extras.some((extra) => extra.status === 'Pending');
  const costs = addUp(quote, extras);

  return {
    job: {
      _id: request._id,
      code: request.code,
      title: request.title,
      status: request.status,
      vendorPaid: request.vendorPaid,
    },
    ...costs,
    vendorAmount: quote ? vendorAmount(costs) : null,
    quoteCode: quote ? quote.code : null,
    extras,
    // which buttons the page shows; the server checks the same rules again on each action
    canRequestExtra: isTechnician && Boolean(quote) && !hasPending && request.status === REQUEST_STATUS.IN_PROGRESS,
    canDecide: isHandler && !request.vendorPaid,
    canPay: isManager && Boolean(quote) && !request.vendorPaid && request.status === REQUEST_STATUS.COMPLETED,
  };
}

// the technician asks for more money during the repair
async function requestExtra(technician, requestId, { amount, reason }) {
  const request = await Request.findById(requestId);
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.technician || !request.technician.equals(technician._id)) {
    throw new AppError(403, 'This job is not assigned to you');
  }
  if (request.status !== REQUEST_STATUS.IN_PROGRESS) {
    throw new AppError(409, `Extra cost can only be asked while the job is ${REQUEST_STATUS.IN_PROGRESS}`);
  }
  if (!(await findAcceptedQuote(request))) {
    throw new AppError(409, 'This job has no accepted quote');
  }
  if (await ExtraCost.exists({ request: request._id, status: 'Pending' })) {
    throw new AppError(409, 'An extra cost is already waiting for an answer');
  }

  const extra = await ExtraCost.create({ request: request._id, amount, reason, requestedBy: technician._id });

  const handlerId = await findHandlerId(request);
  if (handlerId) {
    await notify(handlerId, `${request.code}: ${technician.name} asked for an extra ${taka(amount)}.`, request._id);
  }
  return extra;
}

// decision is 'Approved' or 'Rejected'
async function decideExtra(user, extraId, decision) {
  const extra = await ExtraCost.findById(extraId);
  if (!extra) throw new AppError(404, 'Extra cost not found');

  const request = await Request.findById(extra.request);
  const handlerId = await findHandlerId(request);
  if (!handlerId || !handlerId.equals(user._id)) {
    throw new AppError(403, 'Only the person handling this job can answer this');
  }
  if (request.vendorPaid) throw new AppError(409, 'The vendor is already paid for this job');

  // after completion the payer already has a bill, so an approved extra is added to it
  const quote = await findAcceptedQuote(request);
  const bill = quote ? await RepairBill.findOne({ quote: quote._id }) : null;
  if (decision === 'Approved' && bill && ['Billed', 'Paid'].includes(bill.status)) {
    throw new AppError(409, 'The bill for this repair is already paid or on a monthly bill, so it cannot grow');
  }

  // changes it only if it is still Pending, so two clicks cannot both count
  const updated = await ExtraCost.findOneAndUpdate(
    { _id: extra._id, status: 'Pending' },
    { status: decision, decidedBy: user._id },
    { returnDocument: 'after' }
  );
  if (!updated) throw new AppError(409, 'This extra cost was already answered');
  if (decision === 'Approved' && bill) {
    await RepairBill.updateOne({ _id: bill._id }, { $inc: { amount: extra.amount } });
  }

  const people = [request.vendor, request.technician].filter(Boolean);
  await notifyMany(people, `${request.code}: extra ${taka(extra.amount)} was ${decision.toLowerCase()}.`, request._id);

  return updated;
}

module.exports = {
  findAcceptedQuote,
  findExtras,
  addUp,
  vendorAmount,
  listJobs,
  getJobCost,
  requestExtra,
  decideExtra,
};
