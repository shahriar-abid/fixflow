import axios from 'axios';

// The one axios instance for the whole app.
// Pages never import axios directly - they call functions from src/api/*.js
const client = axios.create({ baseURL: import.meta.env.VITE_API_URL });

// Attach the login token to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  // Success: hand pages the body directly -> { success, data, message }
  (res) => res.data,

  // Failure: reject with the server's body -> { success: false, message, errors? }
  (err) => {
    const hadToken = Boolean(localStorage.getItem('token'));
    if (err.response?.status === 401 && hadToken) {
      // Token expired or invalid: log out and go to the login page
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err.response?.data || { success: false, message: 'Cannot reach the server' });
  }
);

export default client;
