import client from './client';

export const getBuildings = () => client.get('/buildings');
export const getFlats = (buildingId) => client.get(`/buildings/${buildingId}/flats`);

// admin. body: name, area, address, serviceCharge, telegramChannel
export const createBuilding = (body) => client.post('/buildings', body);
export const updateBuilding = (id, body) => client.patch(`/buildings/${id}`, body);
export const setManager = (id, manager) => client.patch(`/buildings/${id}/manager`, { manager });

// manager of the building. body: no, floor
export const createFlat = (buildingId, body) => client.post(`/buildings/${buildingId}/flats`, body);
export const updateFlat = (buildingId, flatId, body) => client.patch(`/buildings/${buildingId}/flats/${flatId}`, body);
// user null = the occupant moves out
export const setOccupant = (buildingId, flatId, user) => client.patch(`/buildings/${buildingId}/flats/${flatId}/occupant`, { user });
// user null = the company owns it again
export const setOwner = (buildingId, flatId, user) => client.patch(`/buildings/${buildingId}/flats/${flatId}/owner`, { user });

// the flats I own
export const getMyFlats = () => client.get('/buildings/my-flats');
// { flat, requests, assets }
export const getMyFlat = (flatId) => client.get(`/buildings/my-flats/${flatId}`);
