'use client';

import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../api/client';
import { useAuthStore } from '../stores/auth.store';

export function useSSE(onEvent: (eventType: string, data: unknown) => void): { connected: boolean } {
  const accessToken = useAuthStore((s) => s.accessToken);
  const [connected, setConnected] = useState(false);
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  useEffect(() => {
    if (!accessToken) {
      setConnected(false);
      return;
    }

    let es: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let delay = 1500;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const url = `${API_BASE_URL}/api/v1/notifications/stream?token=${encodeURIComponent(accessToken)}`;
      es = new EventSource(url);

      es.addEventListener('connected', (ev) => {
        setConnected(true);
        delay = 1500;
        try {
          callbackRef.current('connected', JSON.parse((ev as MessageEvent).data));
        } catch {
          // ignore
        }
      });

      es.addEventListener('notification', (ev) => {
        try {
          callbackRef.current('notification', JSON.parse((ev as MessageEvent).data));
        } catch {
          // ignore
        }
      });

      es.addEventListener('galaxy_update', (ev) => {
        try {
          callbackRef.current('galaxy_update', JSON.parse((ev as MessageEvent).data));
        } catch {
          // ignore
        }
      });

      es.onerror = () => {
        setConnected(false);
        es?.close();
        if (!disposed) {
          retryTimer = setTimeout(connect, delay);
          delay = Math.min(30_000, delay * 2);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      es?.close();
      setConnected(false);
    };
  }, [accessToken]);

  return { connected };
}
