import client from './client';

export const getParts = () => client.get('/parts');
export const getPart = (id) => client.get(`/parts/${id}`);
export const createPart = (body) => client.post('/parts', body);
export const updatePart = (id, body) => client.patch(`/parts/${id}`, body);
export const recordStock = (id, body) => client.post(`/parts/${id}/stock`, body);
