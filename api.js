import axios from 'axios';

const api = axios.create({
  baseURL: '/api', // This works with the proxy you set up in package.json
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Interceptor to add the auth token to every request if it exists.
 * The backend expects the token in the 'x-auth-token' header.
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers['x-auth-token'] = token;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;