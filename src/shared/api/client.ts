'use client';

import axios from 'axios';
import { useAuthStore } from '../stores/auth.store';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string | null> | null = null;

apiClient.interceptors.request.use((reqConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    reqConfig.headers.Authorization = `Bearer ${token}`;
  }
  if (['post', 'put', 'patch'].includes((reqConfig.method ?? '').toLowerCase())) {
    if (!reqConfig.headers['Idempotency-Key']) {
      reqConfig.headers['Idempotency-Key'] =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
  }
  return reqConfig;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as (typeof error.config & { _retry?: boolean }) | undefined;
    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      const { refreshToken, setTokens, clearAuth } = useAuthStore.getState();

      if (!refreshToken) {
        clearAuth();
        return Promise.reject(error);
      }

      if (!refreshPromise) {
        refreshPromise = axios
          .post(`${API_BASE_URL}/api/v1/auth/refresh`, { refreshToken })
          .then((res) => {
            const data = res.data?.data as { accessToken: string; refreshToken: string };
            setTokens(data.accessToken, data.refreshToken);
            return data.accessToken;
          })
          .catch(() => {
            clearAuth();
            if (typeof window !== 'undefined') {
              const isPublicAuthPath = ['/login', '/forgot-password', '/bootstrap'].some((prefix) =>
                window.location.pathname.startsWith(prefix),
              );
              if (!isPublicAuthPath) {
                window.location.href = '/login';
              }
            }
            return null;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const newToken = await refreshPromise;
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(original);
      }
    }
    return Promise.reject(error);
  },
);
