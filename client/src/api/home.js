import client from './client';

// the home page data of the logged-in user's role
export const getHome = () => client.get('/home');
