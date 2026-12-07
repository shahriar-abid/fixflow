import client from './client';

export const login = (body) => client.post('/auth/login', body);
export const getMe = () => client.get('/auth/me');
export const updateMe = (body) => client.patch('/auth/me', body);
// body: { currentPassword, newPassword }
export const changePassword = (body) => client.patch('/auth/password', body);
