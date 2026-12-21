import axios from 'axios';
import {
  executeWithRetry,
  isCanceledError,
  isTemporaryBackendError,
} from '../utils/retryPolicy';
import {
  markRequestExhausted,
  markRequestSettled,
  markRequestWaking,
} from '../utils/serverStatus';

const SESSION_KEY = 'sparelink_auth_session';
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

export function getStoredSession() {
  try {
    const localRaw = localStorage.getItem(SESSION_KEY);
    if (localRaw) return JSON.parse(localRaw);
    const sessionRaw = sessionStorage.getItem(SESSION_KEY);
    if (sessionRaw) return JSON.parse(sessionRaw);
  } catch {
    return null;
  }
  return null;
}

export function saveStoredSession(session, rememberMe = true) {
  clearStoredSession();
  const payload = JSON.stringify(session);
  if (rememberMe) {
    localStorage.setItem(SESSION_KEY, payload);
  } else {
    sessionStorage.setItem(SESSION_KEY, payload);
  }
}

export function clearStoredSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

const rawClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

rawClient.interceptors.request.use((config) => {
  const session = getStoredSession();
  if (session?.token) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  if (config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type'];
  }
  return config;
});

rawClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (isCanceledError(error) || isTemporaryBackendError(error)) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      clearStoredSession();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred';
    const wrapped = new Error(message);
    wrapped.status = error.response?.status;
    return Promise.reject(wrapped);
  }
);

let nextRequestCounter = 0;

function request(config) {
  const requestId = ++nextRequestCounter;
  return executeWithRetry(() => rawClient.request(config), {
    method: config?.method || 'get',
    signal: config?.signal,
    allowUnsafeRetry: Boolean(config?.allowUnsafeRetry),
    onWaking: () => markRequestWaking(requestId),
    onSuccess: () => markRequestSettled(requestId),
    onExhausted: () => markRequestExhausted(requestId),
  });
}

const apiClient = {
  request,
  get: (url, config = {}) => request({ ...config, method: 'get', url }),
  delete: (url, config = {}) => request({ ...config, method: 'delete', url }),
  head: (url, config = {}) => request({ ...config, method: 'head', url }),
  options: (url, config = {}) => request({ ...config, method: 'options', url }),
  post: (url, data, config = {}) => request({ ...config, method: 'post', url, data }),
  put: (url, data, config = {}) => request({ ...config, method: 'put', url, data }),
  patch: (url, data, config = {}) => request({ ...config, method: 'patch', url, data }),
};

export async function wakeUpBackend(signal) {
  return apiClient.get('/health', { signal });
}

export default apiClient;
