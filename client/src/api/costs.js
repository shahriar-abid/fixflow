import client from './client';

// Member-4: job costs and the building fund

// jobs with an accepted quote, with estimated and actual cost
export const getCostJobs = () => client.get('/costs/jobs');
export const getJobCost = (requestId) => client.get(`/costs/jobs/${requestId}`);

// technician. body: { amount, reason }
export const requestExtraCost = (requestId, body) => client.post(`/costs/jobs/${requestId}/extra`, body);
// the job's handler
export const approveExtraCost = (id) => client.patch(`/costs/extra/${id}/approve`);
export const rejectExtraCost = (id) => client.patch(`/costs/extra/${id}/reject`);

// manager. { building, balance, entries, unpaidJobs, unpaidVisitFees }
export const getFund = () => client.get('/costs/fund');
// body: { name, details, amount }
export const addExpense = (body) => client.post('/costs/fund/expenses', body);
export const payVendor = (requestId) => client.post(`/costs/jobs/${requestId}/pay`);
// the visit fee of a rejected quote
export const payVisitFee = (quoteId) => client.post(`/costs/visit-fees/${quoteId}/pay`);

// vendor: payments received
export const getMyPayments = () => client.get('/costs/payments');
