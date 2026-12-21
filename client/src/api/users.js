import client from './client';

// body: name, email, phone, password, role + building | flat | services | skills
export const createAccount = (body) => client.post('/users', body);

// the accounts I look after, with livesIn (a flat or null) and owns (flats)
export const getPeople = () => client.get('/users');
export const setActive = (id, isActive) => client.patch(`/users/${id}/active`, { isActive });
// admin: the committee badge, an empty title takes it away
export const setCommittee = (id, title) => client.patch(`/users/${id}/committee`, { title });
