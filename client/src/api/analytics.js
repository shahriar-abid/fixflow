import client from './client';

// Member-4: the manager's analytics dashboard
// params: { from, to } as "2026-12-01", both optional
// answer: { totals, byCategory, technicians, recurring, spending }
export const getAnalytics = (params = {}) => client.get('/analytics', { params });
