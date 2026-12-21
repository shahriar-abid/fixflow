// The home page of every role: what needs them now, and the numbers they look at first.

const { REQUEST_STATUS: S } = require('../../shared/constants');
const Building = require('../buildings/building.model');
const Flat = require('../buildings/flat.model');
const { listMyFlats } = require('../buildings/myFlats.service');
const Complaint = require('../community/complaint.model');
const Meeting = require('../community/meeting.model');
const { listNotices } = require('../community/notice.service');
const { buildingOf, getMoney, listUnpaidJobs, listUnpaidVisitFees, listVendorPayments } = require('../costs/fund.service');
const { scheduled } = require('../inspections/inspection.service');
const { getFinance } = require('../money/finance.service');
const MonthlyBill = require('../money/monthlyBill.model');
const RepairBill = require('../money/repairBill.model');
const Withdrawal = require('../money/withdrawal.model');
const { getBalances } = require('../money/withdrawal.service');
const MoveInCheck = require('../moveIn/moveInCheck.model');
const Quote = require('../quotes/quote.model');
const { findHandlerId } = require('../quotes/quote.service');
const Request = require('../requests/request.model');

const CLOSED = [S.COMPLETED, S.CANCELLED, S.REJECTED];

// Shared parts

// unpaid bills: { bills: how many, amount: together }.
// A repair bill that is Added or Billed is paid with a monthly bill, so it is not counted again.
async function countUnpaid(filter) {
  const [monthly, repairs] = await Promise.all([
    MonthlyBill.find({ ...filter, status: 'Unpaid' }),
    RepairBill.find({ ...filter, status: 'Unpaid' }),
  ]);
  const amount = monthly.reduce((sum, bill) => sum + bill.total, 0) + repairs.reduce((sum, bill) => sum + bill.amount, 0);
  return { bills: monthly.length + repairs.length, amount };
}

// the jobs whose quote waits for this user's answer
async function findQuotesToAnswer(user, filter) {
  const jobs = [];
  for (const request of await Request.find({ ...filter, status: S.QUOTE_PENDING })) {
    const handlerId = await findHandlerId(request);
    const isMine = Boolean(handlerId) && handlerId.equals(user._id);
    // Pending = the vendor's price is on the table. Countered = the vendor answers next.
    if (isMine && (await Quote.exists({ request: request._id, status: 'Pending' }))) {
      jobs.push({ _id: request._id, code: request.code, title: request.title });
    }
  }
  return jobs;
}

// visits that are not over yet, the first one first
async function findVisits(filter) {
  const requests = await Request.find({ ...filter, status: { $nin: CLOSED } })
    .populate('building', 'name')
    .populate('flat', 'no')
    .populate('technician', 'name');

  const visits = [];
  for (const request of requests) {
    for (const kind of ['inspection', 'repair']) {
      const visit = request[`${kind}Visit`];
      if (!visit?.at || visit.endAt <= new Date()) continue;
      visits.push({
        request: request._id, code: request.code, title: request.title, kind, at: visit.at, endAt: visit.endAt,
        place: `${request.building.name}, ${request.flat ? `flat ${request.flat.no}` : request.area}`,
        technician: request.technician ? request.technician.name : '',
      });
    }
  }
  return visits.sort((a, b) => a.at - b.at);
}

function findNextMeeting(building) {
  return Meeting.findOne({ building, status: 'Planned' }).select('at place');
}

// notices, ongoing common-area issues and the next meeting of each building
async function getNews(buildingIds) {
  const news = [];
  for (const building of await Building.find({ _id: { $in: buildingIds } }).select('name').sort('name')) {
    const [{ notices, issues }, nextMeeting] = await Promise.all([listNotices({ building }), findNextMeeting(building._id)]);
    news.push({ _id: building._id, name: building.name, notices: notices.slice(0, 3), issues, nextMeeting });
  }
  return news;
}

// One function per role

// a resident can also own flats, so this part is for both
async function getOwnerHome(user) {
  const linked = await Flat.find({ $or: [{ owner: user._id }, { occupant: user._id }] });
  const [owed, quotesToAnswer, flats, balances, news] = await Promise.all([
    countUnpaid({ payer: user._id }),
    findQuotesToAnswer(user, { flat: { $in: linked.map((flat) => flat._id) } }),
    listMyFlats(user),
    getBalances(user._id),
    getNews(linked.map((flat) => flat.building)),
  ]);
  return { owed, quotesToAnswer, flats, rentAvailable: balances.reduce((sum, row) => sum + row.available, 0), news };
}

async function getResidentHome(user) {
  const [common, requests, home] = await Promise.all([
    getOwnerHome(user),
    Request.find({ reportedBy: user._id, status: { $nin: CLOSED } }).sort({ createdAt: -1 }).select('code title category status createdAt'),
    Flat.findOne({ occupant: user._id }),
  ]);
  // the check protects a tenant, so someone in their own flat does not need it
  const isTenant = Boolean(home) && !home.owner.equals(user._id);
  const moveInDue = isTenant && !(await MoveInCheck.exists({ flat: home._id, by: user._id }));
  return { ...common, requests, moveInDue };
}

async function getManagerHome(user) {
  const building = buildingOf(user);
  const countRequests = (...statuses) => Request.countDocuments({ building, status: { $in: statuses } });

  const [
    toReview, toSend, waitingForVendor, toCheck, quotesToAnswer, unpaidJobs, visitFees, withdrawals, openComplaints, unpaidBills, fund, nextMeeting,
  ] = await Promise.all([
    countRequests(S.SUBMITTED),
    countRequests(S.APPROVED),
    countRequests(S.VENDOR_REQUESTED),
    countRequests(S.PENDING_VERIFICATION, S.REOPENED),
    findQuotesToAnswer(user, { building }),
    listUnpaidJobs(building),
    listUnpaidVisitFees(building),
    Withdrawal.countDocuments({ building, status: 'Pending' }),
    Complaint.countDocuments({ building, status: 'Open' }),
    countUnpaid({ building }),
    getMoney(building),
    findNextMeeting(building),
  ]);
  return {
    toReview, toSend, waitingForVendor, toCheck, quotesToAnswer, vendorsToPay: unpaidJobs.length + visitFees.length, withdrawals,
    openComplaints, unpaidBills, fund, nextMeeting,
  };
}

async function getVendorHome(user) {
  const vendor = user._id;
  const [newJobs, visitsToMove, quotesToRevise, quotesWaiting, visits, payments] = await Promise.all([
    Request.countDocuments({ vendor, status: S.VENDOR_REQUESTED }),
    Request.countDocuments({ vendor, status: { $nin: CLOSED }, 'reschedule.status': 'Pending' }),
    Quote.countDocuments({ vendor, status: 'Countered' }),
    Quote.countDocuments({ vendor, status: 'Pending' }),
    findVisits({ vendor }),
    listVendorPayments(user),
  ]);
  return {
    newJobs, visitsToMove, quotesToRevise, quotesWaiting, visits, payments: payments.slice(0, 5),
    // payments leave the fund, so they are saved as negative amounts
    received: -payments.reduce((sum, payment) => sum + payment.amount, 0),
  };
}

async function getTechnicianHome(user) {
  const technician = user._id;
  const [visits, jobsToQuote, quotesToRevise, jobsToFinish, weather] = await Promise.all([
    findVisits({ technician }),
    Request.countDocuments({ technician, status: S.INSPECTION_SCHEDULED }),
    Quote.countDocuments({ technician, status: 'Countered' }),
    Request.find({ technician, status: { $in: [S.REPAIR_SCHEDULED, S.IN_PROGRESS] } }).select('code title category status repairVisit'),
    scheduled(user),
  ]);
  return { visits, jobsToQuote, quotesToRevise, jobsToFinish, weather };
}

async function getAdminHome(user) {
  const [finance, owed, withoutManager] = await Promise.all([
    getFinance(user, 'month'),
    countUnpaid({ payer: user._id }),
    Building.find({ manager: null }).sort('name'),
  ]);
  return { ...finance, owed, withoutManager: withoutManager.map((building) => building.name) };
}

const HOMES = {
  resident: getResidentHome,
  owner: getOwnerHome,
  manager: getManagerHome,
  vendor: getVendorHome,
  technician: getTechnicianHome,
  admin: getAdminHome,
};

function getHome(user) {
  return HOMES[user.role](user);
}

module.exports = { getHome };
