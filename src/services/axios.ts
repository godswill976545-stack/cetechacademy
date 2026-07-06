import axios, {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';

/**
 * Shared axios instance for all client-side API calls.
 * All requests hit our own Next.js route handlers under `/api`, which perform
 * Clerk authentication server-side — no tokens are exposed to the browser.
 */
const instance = axios.create({
  baseURL: '/api',
  headers: {
    // Marks requests as same-origin XHR (helps route handlers reject naive CSRF).
    'X-Requested-With': 'XMLHttpRequest',
  },
});

instance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => config,
  (error: AxiosError) => Promise.reject(error)
);

instance.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    // On auth failure for a protected resource, bounce to login.
    if (typeof window !== 'undefined' && error.response?.status === 401) {
      const path = window.location.pathname;
      if (path.startsWith('/portal')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default instance;
