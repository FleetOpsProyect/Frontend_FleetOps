import axios from 'axios';
import { normalizeApiError } from '../utils/errorHandler';

export const SESSION_STORAGE_KEY = 'fleetops_session_v1';
export const UNAUTHORIZED_EVENT = 'fleetops:unauthorized';

function generateCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getStoredSessionMeta(): { idToken: string | null; isDidacticNoAuth: boolean } {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return { idToken: null, isDidacticNoAuth: false };
    const parsed = JSON.parse(raw) as { idToken?: string; isDidacticNoAuth?: boolean };
    return {
      idToken: parsed.idToken ?? null,
      isDidacticNoAuth: Boolean(parsed.isDidacticNoAuth),
    };
  } catch {
    return { idToken: null, isDidacticNoAuth: false };
  }
}

const baseURL = import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_API_GATEWAY_URL || 'https://pszxfbn1l0.execute-api.us-east-1.amazonaws.com');

export const apiClient = axios.create({
  baseURL,
  timeout: 12000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const { idToken } = getStoredSessionMeta();
  if (idToken) {
    config.headers.Authorization = `Bearer ${idToken}`;
  }
  if (!config.headers['X-Correlation-Id']) {
    config.headers['X-Correlation-Id'] = generateCorrelationId();
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);
    const { isDidacticNoAuth } = getStoredSessionMeta();
    if (normalized.status === 401 && !isDidacticNoAuth && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(normalized);
  },
);
