import axios from 'axios';
import { hasAuthSession, clearAuthSession, isPublicEndpoint } from './auth-guard';

const API_URL = import.meta.env.VITE_API_URL ?? '/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

function addRefreshSubscriber(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

// Client-side Auth Guard: intercept requests before they leave the browser
api.interceptors.request.use(
  (config) => {
    // Public endpoints are always allowed
    if (isPublicEndpoint(config.url)) {
      return config;
    }

    // Block non-public requests if the user is not authenticated
    if (!hasAuthSession()) {
      return Promise.reject(
        new axios.CanceledError('Request blocked by ClientAuthGuard: User is not authenticated'),
      );
    }

    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    // If request was blocked by ClientAuthGuard, reject cleanly without retry
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    const original = error.config;

    // Do not attempt refresh on public auth endpoints or retried requests
    if (
      error.response?.status !== 401 ||
      original?._retry ||
      original?.url?.includes('/auth/login') ||
      original?.url?.includes('/auth/signup') ||
      original?.url?.includes('/auth/refresh')
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve) => {
        addRefreshSubscriber(() => {
          resolve(api(original));
        });
      });
    }

    if (original) {
      original._retry = true;
    }
    isRefreshing = true;

    try {
      const { data } = await axios.post(
        `${API_URL}/auth/refresh`,
        {},
        { withCredentials: true },
      );

      isRefreshing = false;
      onRefreshed(data.user);

      return api(original);
    } catch (refreshError) {
      isRefreshing = false;
      refreshSubscribers = [];
      clearAuthSession();
      return Promise.reject(refreshError);
    }
  },
);

