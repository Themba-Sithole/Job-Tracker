import axios from 'axios';

const baseURL = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('jt_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const isAuthRoute = () => {
  const path = window.location.pathname;
  return path === '/login' || path === '/register';
};

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    const isAuthRequest = url.includes('/auth/login') || url.includes('/auth/register');

    if (err.response?.status === 401 && !isAuthRequest) {
      localStorage.removeItem('jt_token');
      localStorage.removeItem('jt_user');
      if (!isAuthRoute()) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
