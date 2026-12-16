import client from './client';

// body: name, email, phone, password, role + building | flat | services | skills
export const createAccount = (body) => client.post('/users', body);
