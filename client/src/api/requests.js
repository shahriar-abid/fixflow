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
