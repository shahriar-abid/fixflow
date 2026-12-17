// The flats a person owns: who lives there, what they earn and what their repairs cost.

const AppError = require('../../shared/AppError');
const { REQUEST_STATUS: S } = require('../../shared/constants');
const Asset = require('../assets/asset.model');
const MonthlyBill = require('../money/monthlyBill.model');
const RepairBill = require('../money/repairBill.model');
const Request = require('../requests/request.model');
const Flat = require('./flat.model');

const CLOSED = [S.COMPLETED, S.CANCELLED, S.REJECTED];

async function addNumbers(owner, flat) {
  const [openRepairs, paidBills, repairBills] = await Promise.all([
    Request.countDocuments({ flat: flat._id, status: { $nin: CLOSED } }),
    MonthlyBill.find({ flat: flat._id, owner: owner._id, status: 'Paid' }),
    RepairBill.find({ flat: flat._id, payer: owner._id }),
  ]);
  return {
    ...flat,
    openRepairs,
    rentCollected: paidBills.reduce((sum, bill) => sum + bill.rent, 0),
    repairCosts: repairBills.reduce((sum, bill) => sum + bill.amount, 0),
  };
}

async function listMyFlats(owner) {
  const flats = await Flat.find({ owner: owner._id }).sort('no').populate('building', 'name').populate('occupant', 'name').lean();
  return Promise.all(flats.map((flat) => addNumbers(owner, flat)));
}

// one flat with its repair history and the condition of its appliances
async function getMyFlat(owner, flatId) {
  const flat = await Flat.findOne({ _id: flatId, owner: owner._id }).populate('building', 'name').populate('occupant', 'name').lean();
  if (!flat) throw new AppError(404, 'Flat not found');

  const [full, requests, assets] = await Promise.all([
    addNumbers(owner, flat),
    Request.find({ flat: flat._id }).sort({ createdAt: -1 }).select('code title category status createdAt'),
    Asset.find({ flat: flat._id, status: { $ne: 'Retired' } }).sort('code').select('name type location status'),
  ]);
  return { flat: full, requests, assets };
}

module.exports = { listMyFlats, getMyFlat };
