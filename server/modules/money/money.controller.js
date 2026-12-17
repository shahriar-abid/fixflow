const billService = require('./bill.service');
const withdrawalService = require('./withdrawal.service');
const financeService = require('./finance.service');

async function getMine(req, res) {
  const data = await billService.getMine(req.user);
  res.json({ success: true, data });
}

async function addDemoMoney(req, res) {
  const wallet = await billService.addDemoMoney(req.user, req.body.amount);
  res.json({ success: true, data: { wallet }, message: 'Demo money added' });
}

async function payMonthlyBill(req, res) {
  const bill = await billService.payMonthlyBill(req.user, req.params.id);
  res.json({ success: true, data: bill, message: 'Bill paid' });
}

async function payRepairBill(req, res) {
  const bill = await billService.payRepairBill(req.user, req.params.id);
  res.json({ success: true, data: bill, message: 'Bill paid' });
}

async function addToMonthlyBill(req, res) {
  const bill = await billService.addToMonthlyBill(req.user, req.params.id);
  res.json({ success: true, data: bill, message: 'Added to your next monthly bill' });
}

async function requestWithdrawal(req, res) {
  const withdrawal = await withdrawalService.requestWithdrawal(req.user, req.body);
  res.status(201).json({ success: true, data: withdrawal, message: 'Withdrawal requested' });
}

// manager

async function getBuildingBills(req, res) {
  const data = await billService.getBuildingBills(req.user);
  res.json({ success: true, data });
}

async function generateBills(req, res) {
  const result = await billService.generateBills(req.user);
  res.status(201).json({ success: true, data: result, message: `${result.created} new bill(s)` });
}

async function listTenancies(req, res) {
  const tenancies = await billService.listTenancies(req.user);
  res.json({ success: true, data: tenancies });
}

async function setTenancy(req, res) {
  const tenancy = await billService.setTenancy(req.user, req.params.flatId, req.body);
  res.json({ success: true, data: tenancy, message: 'Rent saved' });
}

async function listWithdrawals(req, res) {
  const withdrawals = await withdrawalService.listForManager(req.user);
  res.json({ success: true, data: withdrawals });
}

async function disburse(req, res) {
  const withdrawal = await withdrawalService.disburse(req.user, req.params.id, req.body.reference);
  res.json({ success: true, data: withdrawal, message: 'Withdrawal disbursed' });
}

async function decline(req, res) {
  const withdrawal = await withdrawalService.decline(req.user, req.params.id, req.body.reason);
  res.json({ success: true, data: withdrawal, message: 'Withdrawal declined' });
}

// admin

async function getFinance(req, res) {
  const data = await financeService.getFinance(req.user, req.query.range || 'month');
  res.json({ success: true, data });
}

module.exports = {
  getMine, addDemoMoney, payMonthlyBill, payRepairBill, addToMonthlyBill, requestWithdrawal,
  getBuildingBills, generateBills, listTenancies, setTenancy, listWithdrawals, disburse, decline, getFinance,
};
