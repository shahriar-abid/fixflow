import client from './client';

// resident, owner and admin (the company owns flats too):
// { wallet, monthlyBills, repairBills, homeFlat, balances, entries, withdrawals }
export const getMyMoney = () => client.get('/money/mine');
export const addDemoMoney = (amount) => client.post('/money/wallet', { amount });
export const payMonthlyBill = (id) => client.post(`/money/monthly-bills/${id}/pay`);
export const payRepairBill = (id) => client.post(`/money/repair-bills/${id}/pay`);
export const addToMonthlyBill = (id) => client.post(`/money/repair-bills/${id}/add`);
// body: { building, amount, bankDetails }
export const requestWithdrawal = (body) => client.post('/money/withdrawals', body);

// manager. { month, monthlyBills, repairBills }
export const getBuildingBills = () => client.get('/money/bills');
export const generateBills = () => client.post('/money/bills/generate');
export const getTenancies = () => client.get('/money/tenancies');
// body: { rent, since }
export const setTenancy = (flatId, body) => client.put(`/money/tenancies/${flatId}`, body);
export const getWithdrawals = () => client.get('/money/withdrawals');
export const disburseWithdrawal = (id, reference) => client.patch(`/money/withdrawals/${id}/disburse`, { reference });
export const declineWithdrawal = (id, reason) => client.patch(`/money/withdrawals/${id}/decline`, { reason });

// admin. range: month or all
export const getFinance = (range) => client.get('/money/finance', { params: { range } });
