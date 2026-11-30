import client from './client';

// Maintenance requests (Member-1). Every function returns the server's body:
// { success, data, message?, meta? }

// formData: a FormData with the fields + "photos" files.
// When the body is FormData, axios sends it as multipart/form-data itself.
export const createRequest = (formData) => client.post('/requests', formData);

// params: { page, limit }  ->  /requests/mine?page=1&limit=10
export const getMyRequests = (params) => client.get('/requests/mine', { params });

export const getRequest = (id) => client.get(`/requests/${id}`);

// formData: changed fields, new "photos" files, and "removePhotos" publicIds
export const updateRequest = (id, formData) => client.patch(`/requests/${id}`, formData);

export const cancelRequest = (id, reason) => client.patch(`/requests/${id}/cancel`, { reason });
