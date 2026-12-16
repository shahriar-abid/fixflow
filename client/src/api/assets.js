import client from './client';

// Member-3

export const runMaintenanceCheck = () => client.post('/assets/maintenance-check');
export const getAssets = () => client.get('/assets');
export const getMaintenanceHistory = (id) => client.get(`/assets/${id}/history`);
export const getAsset = (id) => client.get(`/assets/${id}`);
export const getSuppliers = () => client.get('/assets/suppliers');

// body: name, type, flat, location, model, installDate, warrantyEnd, supplier, serviceIntervalDays, lastServiceDate
export const createAsset = (body) => client.post('/assets', body);
export const updateAsset = (id, body) => client.patch(`/assets/${id}`, body);

export const retireAsset = (id) => client.patch(`/assets/${id}/retire`);
export const deleteAsset = (id) => client.delete(`/assets/${id}`);
