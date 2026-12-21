// Member-4: the rule-based suggestion, used when the LLM is not available.
// It looks for known words in the title and description.

// first match wins, so the more specific categories come first
const CATEGORY_WORDS = [
  ['Lift', ['lift', 'elevator']],
  ['HVAC', [' ac ', 'a/c', 'air condition', 'cooling', 'aircon', 'ventilation', 'exhaust fan']],
  ['Plumbing', ['leak', 'pipe', 'tap', 'drain', 'water', 'toilet', 'flush', 'sink', 'basin', 'commode', 'geyser', 'shower']],
  ['Electrical', ['light', 'switch', 'socket', 'wire', 'wiring', 'power', 'electric', 'spark', 'fuse', 'breaker', 'fan', 'bulb']],
  ['Appliance', ['fridge', 'refrigerator', 'oven', 'microwave', 'washing machine', 'stove', 'hood', 'heater']],
  ['Structural', ['crack', 'wall', 'ceiling', 'roof', 'door', 'window', 'floor', 'tile', 'paint', 'damp', 'seepage']],
];

// words that make a job urgent
const EMERGENCY_WORDS = ['fire', 'smoke', 'spark', 'gas smell', 'stuck', 'trapped', 'flood', 'shock', 'burning', 'collapse'];
const HIGH_WORDS = ['not working', 'no water', 'no power', 'leaking', 'leak', 'broken', 'not cooling', 'overflow'];
const LOW_WORDS = ['paint', 'minor', 'small', 'slow', 'noise', 'cosmetic', 'loose'];

function hasAny(text, words) {
  return words.some((word) => text.includes(word));
}

function pickCategory(text) {
  for (const [category, words] of CATEGORY_WORDS) {
    if (hasAny(text, words)) return category;
  }
  return 'Other';
}

function pickPriority(text) {
  if (hasAny(text, EMERGENCY_WORDS)) return 'Emergency';
  if (hasAny(text, HIGH_WORDS)) return 'High';
  if (hasAny(text, LOW_WORDS)) return 'Low';
  return 'Medium';
}

// the first sentence of the description, at most 150 characters
function shortSummary(request) {
  const firstSentence = request.description.split(/(?<=[.!?])\s/)[0];
  let summary = `${request.title}: ${firstSentence}`;
  if (summary.length > 150) summary = `${summary.slice(0, 147)}...`;
  return summary;
}

function ruleSuggestion(request) {
  // a space at both ends so " ac " also matches as the first or last word
  const text = ` ${request.title} ${request.description} `.toLowerCase();
  return {
    category: pickCategory(text),
    priority: pickPriority(text),
    summary: shortSummary(request),
  };
}

module.exports = { ruleSuggestion };
