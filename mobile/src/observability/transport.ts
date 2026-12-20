import { fetch } from 'expo/fetch';

function apiOrigin() {
  const base = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!base) return null;
  try {
    const url = new URL(base);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
    const localIPv4 = /^(?:10\.(?:\d{1,3}\.){2}\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/.test(url.hostname);
    const allowLocal = process.env.EXPO_PUBLIC_TELEMETRY_ALLOW_LAN_HTTP === 'true' && localIPv4;
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && (__DEV__ || allowLocal))) return null;
    return url.origin;
  } catch { return null; }
}

// Retry briefly if iOS is waiting for local-network permission. No data is persisted.
export function sendTelemetry(path: '' | '/activity', payload: Record<string, unknown>) {
  const origin = apiOrigin();
  if (!origin) return;
  const body = JSON.stringify(payload);
  async function deliver() {
    for (const delay of [0, 1500, 4000, 8000]) {
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const response = await fetch(`${origin}/api/telemetry${path}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
          signal: controller.signal,
        });
        if (response.ok || (response.status < 500 && response.status !== 429)) return;
      } catch { /* Network unavailable. */ }
      finally { clearTimeout(timeout); }
    }
  }
  void deliver().catch(() => undefined);
}
