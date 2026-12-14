// Member-4: the AI suggestion on the manager's review screen.
// The LLM (Google Gemini) suggests a category, a priority and a summary.
// Nothing changes until the manager presses "Use this suggestion".
const AppError = require('../../shared/AppError');
const { REQUEST_STATUS, CATEGORIES, PRIORITIES } = require('../../shared/constants');
const Request = require('../requests/request.model');
const Comment = require('../comments/comment.model');
const { ruleSuggestion } = require('./ai.rules');

// the model can be changed in .env without touching the code
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
// give up on Gemini after 15 seconds and use the rules instead
const TIMEOUT_MS = 15000;

// 404 if missing, 403 if it is in another manager's building
async function findBuildingRequest(manager, id) {
  const request = await Request.findById(id).populate('flat', 'no');
  if (!request) throw new AppError(404, 'Request not found');
  if (!request.building.equals(manager.building)) {
    throw new AppError(403, 'This request is not in your building');
  }
  return request;
}

// what we tell Gemini. Only the problem itself: no names, phone numbers or flat owners.
function buildPrompt(request) {
  let place = 'inside a flat';
  if (request.scope === 'common') place = `in a common area of the building: ${request.area}`;

  return [
    'You help the manager of a residential building in Dhaka sort repair requests.',
    `Allowed categories: ${CATEGORIES.join(', ')}.`,
    `Allowed priorities: ${PRIORITIES.join(', ')}.`,
    'Emergency = danger to people or property right now (fire, sparks, flooding, someone stuck in a lift).',
    'High = something important does not work. Medium = it works badly. Low = small or cosmetic.',
    'Answer only with JSON like {"category": "...", "priority": "...", "summary": "..."}.',
    'The summary is one plain English sentence of at most 25 words for the manager.',
    '',
    `Where: ${place}`,
    `Title: ${request.title}`,
    `Description: ${request.description}`,
  ].join('\n');
}

// calls Gemini; returns { category, priority, summary } or throws
async function askGemini(request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set');
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPrompt(request) }] }],
      // ask for JSON only, and keep the answers steady
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!res.ok) throw new Error(`Gemini answered ${res.status}`);
  const body = await res.json();

  // the answer text is in the first candidate's parts
  const parts = body.candidates?.[0]?.content?.parts || [];
  const textPart = parts.find((part) => part.text && !part.thought);
  if (!textPart) throw new Error('Gemini gave no text');

  const answer = JSON.parse(textPart.text);

  // never trust the model blindly: only allowed values get through
  if (!CATEGORIES.includes(answer.category)) throw new Error(`Unknown category: ${answer.category}`);
  if (!PRIORITIES.includes(answer.priority)) throw new Error(`Unknown priority: ${answer.priority}`);
  if (typeof answer.summary !== 'string' || !answer.summary.trim()) throw new Error('No summary');

  return {
    category: answer.category,
    priority: answer.priority,
    summary: answer.summary.trim().slice(0, 300),
  };
}

// manager: get a suggestion for a Submitted request
async function suggest(manager, id) {
  const request = await findBuildingRequest(manager, id);
  if (request.status !== REQUEST_STATUS.SUBMITTED) {
    throw new AppError(409, 'Suggestions are only for requests waiting for review');
  }

  try {
    let suggestion;
    try {
      suggestion = await askGemini(request);
    } catch (err) {
      // 503 = Google is busy for a moment: wait 2 seconds and try once more
      if (!err.message.includes('503')) throw err;
      await new Promise((resolve) => setTimeout(resolve, 2000));
      suggestion = await askGemini(request);
    }
    return { ...suggestion, source: 'llm' };
  } catch (err) {
    // the LLM is down, slow, out of quota or not set up: fall back to the rules
    console.warn(`AI suggestion for ${request.code} used the rules: ${err.message}`);
    return { ...ruleSuggestion(request), source: 'rules' };
  }
}

// manager: confirm the suggestion. Changes the category and priority while still Submitted.
async function applySuggestion(manager, id, { category, priority }) {
  const request = await findBuildingRequest(manager, id);
  if (request.status !== REQUEST_STATUS.SUBMITTED) {
    throw new AppError(409, 'A suggestion can only be used before the request is reviewed');
  }

  const changes = [];
  if (request.category !== category) changes.push(`category ${request.category} → ${category}`);
  if (request.priority !== priority) changes.push(`priority ${request.priority} → ${priority}`);
  if (changes.length === 0) return { request, message: 'The request already matches the suggestion' };

  request.category = category;
  request.priority = priority;
  await request.save();

  // a comment, so the resident and the timeline show what the manager changed
  await Comment.create({
    request: request._id,
    author: manager._id,
    text: `Manager used the AI suggestion: ${changes.join(', ')}.`,
  });

  return { request, message: 'Suggestion used. Approve the request to send it on.' };
}

module.exports = { suggest, applySuggestion };
