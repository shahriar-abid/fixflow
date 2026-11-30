import client from './client';

export const signup = (body) => client.post('/auth/signup', body);
export const login = (body) => client.post('/auth/login', body);
export const getMe = () => client.get('/auth/me');
export const updateMe = (body) => client.patch('/auth/me', body);
