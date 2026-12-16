import axios from 'axios';

// the one axios instance, used by every file in src/api
// in production the site and the API share one address
const client = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

// send the login token with every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  // pages get the body itself: { success, data, message }
  (res) => res.data,

  // on failure pages get the server's error body
  (err) => {
    const hadToken = Boolean(localStorage.getItem('token'));
    if (err.response?.status === 401 && hadToken) {
      // token expired: log out
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err.response?.data || { success: false, message: 'Cannot reach the server' });
  }
);

export default client;
