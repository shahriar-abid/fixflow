import client from './client';

export const getBuildings = () => client.get('/buildings');
export const getFlats = (buildingId) => client.get(`/buildings/${buildingId}/flats`);
