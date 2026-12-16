import client from './client';

// Member-4

// technician: requests waiting for my quote
export const getJobsToQuote = () => client.get('/quotes/jobs');
// body: { request, diagnosis, visitFee, labour, parts, note }
export const createQuote = (body) => client.post('/quotes', body);

export const getQuotes = () => client.get('/quotes');
// { request, quotes, canDecide }
export const getRequestQuotes = (requestId) => client.get(`/quotes/request/${requestId}`);

// manager: handle a job the payer was handling
export const takeOverRequest = (requestId) => client.patch(`/quotes/request/${requestId}/take-over`);

export const acceptQuote = (id) => client.patch(`/quotes/${id}/accept`);
export const rejectQuote = (id, note) => client.patch(`/quotes/${id}/reject`, { note });
// body: { amount, note }
export const counterQuote = (id, body) => client.patch(`/quotes/${id}/counter`, body);
export const reviseQuote = (id, body) => client.patch(`/quotes/${id}/revise`, body);
