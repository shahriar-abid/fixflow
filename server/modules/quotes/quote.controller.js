const quoteService = require('./quote.service');

// GET /api/quotes/jobs
async function listJobs(req, res) {
  const jobs = await quoteService.listJobsToQuote(req.user);
  res.json({ success: true, data: jobs });
}

// POST /api/quotes
async function create(req, res) {
  const quote = await quoteService.createQuote(req.user, req.body);
  res.status(201).json({ success: true, data: quote, message: 'Quote posted' });
}

// GET /api/quotes
async function list(req, res) {
  const quotes = await quoteService.listQuotes(req.user);
  res.json({ success: true, data: quotes });
}

// GET /api/quotes/request/:requestId
async function listForRequest(req, res) {
  const data = await quoteService.listRequestQuotes(req.user, req.params.requestId);
  res.json({ success: true, data });
}

// PATCH /api/quotes/request/:requestId/take-over
async function takeOver(req, res) {
  const request = await quoteService.takeOver(req.user, req.params.requestId);
  res.json({ success: true, data: request, message: 'You are now handling this job' });
}

// PATCH /api/quotes/:id/accept
async function accept(req, res) {
  const quote = await quoteService.acceptQuote(req.user, req.params.id);
  res.json({ success: true, data: quote, message: 'Quote accepted' });
}

// PATCH /api/quotes/:id/reject
async function reject(req, res) {
  const quote = await quoteService.rejectQuote(req.user, req.params.id, req.body.note);
  res.json({ success: true, data: quote, message: 'Quote rejected' });
}

// PATCH /api/quotes/:id/counter
async function counter(req, res) {
  const quote = await quoteService.counterQuote(req.user, req.params.id, req.body);
  res.json({ success: true, data: quote, message: 'Counter-offer sent' });
}

// PATCH /api/quotes/:id/revise
async function revise(req, res) {
  const quote = await quoteService.reviseQuote(req.user, req.params.id, req.body);
  res.json({ success: true, data: quote, message: 'Quote revised' });
}

module.exports = { listJobs, create, list, listForRequest, takeOver, accept, reject, counter, revise };
