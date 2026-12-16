import client from './client';

// Member-2

// manager
export const getRequestsByStatus = (status) => client.get('/dispatch/requests', { params: { status } });
// body: { priority, billTo, asset }
export const approveRequest = (id, body) => client.patch(`/dispatch/requests/${id}/approve`, body);
export const rejectRequest = (id, reason) => client.patch(`/dispatch/requests/${id}/reject`, { reason });
// body: { vendor, note }
export const sendToVendor = (id, body) => client.patch(`/dispatch/requests/${id}/send`, body);

// vendor
export const getVendorJobs = () => client.get('/dispatch/jobs');
export const getVendorTechnicians = () => client.get('/dispatch/technicians');
export const assignTechnician = (id, body) => client.patch(`/dispatch/jobs/${id}/assign`, body);
export const scheduleVisit = (id, kind, body) => client.patch(`/dispatch/jobs/${id}/visits/${kind}`, body);
export const requestReschedule = (id, kind, body) => client.patch(`/dispatch/requests/${id}/visits/${kind}/reschedule`, body);
export const declineJob = (id, reason) => client.patch(`/dispatch/jobs/${id}/decline`, { reason });

// technician
export const getDailyTask = () => client.get('/dispatch/daily-task');
export const getWork = (id) => client.get(`/dispatch/jobs/${id}/work`);
export const updateWork = (id, action, body) => client.patch(`/dispatch/jobs/${id}/work/${action}`, body);
export const connectCalendar = () => client.post('/dispatch/calendar/connect', {}, { withCredentials: true });
export const syncCalendar = () => client.post('/dispatch/calendar/sync');
export const disconnectCalendar = () => client.delete('/dispatch/calendar');
