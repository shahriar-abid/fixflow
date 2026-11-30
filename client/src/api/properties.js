import client from './client';

export const getProperties = () => client.get('/properties');
export const getUnits = (propertyId) => client.get(`/properties/${propertyId}/units`);
