// Member-4: reads the request, calls the AI service, sends the answer
const aiService = require('./ai.service');

// POST /api/ai/requests/:id/suggest
async function suggest(req, res) {
  const suggestion = await aiService.suggest(req.user, req.params.id);
  res.json({ success: true, data: suggestion });
}

// PATCH /api/ai/requests/:id/apply  body: { category, priority }
async function apply(req, res) {
  const { request, message } = await aiService.applySuggestion(req.user, req.params.id, req.body);
  res.json({ success: true, data: request, message });
}

module.exports = { suggest, apply };
