import client from './client';

// Member-4: the AI suggestion on the manager's review screen

// { category, priority, summary, source: 'llm' | 'rules' }
export const getSuggestion = (requestId) => client.post(`/ai/requests/${requestId}/suggest`);
// body: { category, priority }
export const applySuggestion = (requestId, body) => client.patch(`/ai/requests/${requestId}/apply`, body);
