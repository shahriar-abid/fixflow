import client from './client';

export const getInspections = () => client.get('/inspections');
export const saveLocation = point => client.put('/inspections/location', point);
export const checkWeather = () => client.post('/inspections/check');
export const demoWeather = condition => client.post('/inspections/demo', { condition });
export const inspectionAction = (id, phase, action, body) => client.post(`/inspections/${id}/${phase}/${action}`, body);
