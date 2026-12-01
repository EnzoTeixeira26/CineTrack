import axios from 'axios';
import { getItem, removeItem } from './storage';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

export const TOKEN_KEY = '@cinetrack:token';
export const USER_KEY = '@cinetrack:user';

const api = axios.create({
  baseURL,
});

api.interceptors.request.use((config) => {
  const token = getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      removeItem(TOKEN_KEY);
      removeItem(USER_KEY);
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;