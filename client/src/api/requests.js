import client from './client';

// Member-1

// formData holds the fields and the "photos" files; axios sends it as multipart
export const createRequest = (formData) => client.post('/requests', formData);

// params: { page, limit, status, place, from, to }
export const getMyRequests = (params) => client.get('/requests/mine', { params });

export const getRequest = (id) => client.get(`/requests/${id}`);

// formData: changed fields, new "photos" and "removePhotos" (publicIds)
export const updateRequest = (id, formData) => client.patch(`/requests/${id}`, formData);

export const cancelRequest = (id, reason) => client.patch(`/requests/${id}/cancel`, { reason });

// appliances in my own flat, for the report form
export const getMyFlatAssets = () => client.get('/requests/my-flat-assets');

// open common-area requests of my building
export const getBuildingIssues = () => client.get('/requests/building-issues');
export const addMeToo = (id) => client.post(`/requests/${id}/me-too`);
export const removeMeToo = (id) => client.delete(`/requests/${id}/me-too`);

// after the repair
export const confirmRepair = (id) => client.patch(`/requests/${id}/confirm`);
export const reopenRequest = (id, reason) => client.patch(`/requests/${id}/reopen`, { reason });
export const rateRepair = (id, stars, comment) => client.post(`/requests/${id}/rating`, { stars, comment });

// manager
export const sendBackRequest = (id, note) => client.patch(`/requests/${id}/send-back`, { note });
export const remindResident = (id) => client.post(`/requests/${id}/remind`);
// Pending Verification and Reopened jobs of the manager's building
export const getJobsToClose = () => client.get('/requests/to-close');
