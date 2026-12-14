import client from './client';

// Member-4: the manager's analytics dashboard
// { totals, byCategory, technicians, recurring, spending }
export const getAnalytics = () => client.get('/analytics');
