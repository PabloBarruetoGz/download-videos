import { fetch } from 'expo/fetch';

function apiOrigin() {
  const base = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!base) return null;
  try {
    const url = new URL(base);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
    if (url.protocol !== 'https:' && !(__DEV__ && url.protocol === 'http:')) return null;
    return url.origin;
  } catch { return null; }
}

// Telemetry is best effort and never blocks a user action.
export function sendTelemetry(path: '' | '/activity', payload: Record<string, unknown>) {
  const origin = apiOrigin();
  if (!origin) return;
  try {
    void fetch(`${origin}/api/telemetry${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => undefined);
  } catch { /* Reporting must not interrupt the app. */ }
}
