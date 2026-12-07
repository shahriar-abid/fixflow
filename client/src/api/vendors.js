import client from './client';

// Member-4
// vendor and technician accounts are created with createAccount() from api/users.js

export const getVendors = () => client.get('/vendors');
export const getMyTechnicians = () => client.get('/vendors/technicians');
