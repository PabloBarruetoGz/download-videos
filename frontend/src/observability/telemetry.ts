import { env } from '@/config/env';
type Operation =
  | 'uncaught'
  | 'unhandled_rejection'
  | 'render'
  | 'download'
  | 'history_read'
  | 'history_write'
  | 'share'
  | 'preview'
  | 'delete';

function details(error: unknown) {
  const name =
    error instanceof Error &&
    /^(Error|TypeError|RangeError|SyntaxError|ReferenceError|SystemError|[A-Za-z]+Exception)$/.test(
      error.name,
    )
      ? error.name
      : 'Error';
  const frames =
    error instanceof Error
      ? (error.stack ?? '')
          .split('\n')
          .slice(1)
          .flatMap((line) => {
            const match = line.match(
              /(?:^|[\\/ (])([A-Za-z0-9_.-]{1,100}\.(?:tsx?|jsx?)):(\d{1,8}):(\d{1,8})\)?\s*$/,
            );
            return match ? [`${match[1]}:${match[2]}:${match[3]}`] : [];
          })
          .slice(0, 12)
      : [];
  const message = error instanceof Error ? error.message : '';
  const reason = /network|fetch|connect|timeout|timed out/i.test(message)
    ? 'network'
    : /permission|denied|unauthorized/i.test(message)
      ? 'permission'
      : /disk|space|file|storage|historial/i.test(message)
        ? 'storage'
        : /unavailable|not available|disponible|compatible/i.test(message)
          ? 'unavailable'
          : 'unknown';
  return { errorName: name, frames, reason };
}

let windowStart = 0;
let count = 0;

export function reportError(operation: Operation, error: unknown) {
  const endpoint = telemetryEndpoint();
  if (!endpoint) return;
  if (Date.now() - windowStart > 60000) {
    windowStart = Date.now();
    count = 0;
  }
  if (++count > 20) return;
  // Reporting must never interrupt the application or create another rejection.
  try {
    void fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'web', operation, ...details(error) }),
    }).catch(() => undefined);
  } catch {
    /* Reporting is best effort. */
  }
}

function telemetryEndpoint() {
  return `${env.apiBaseUrl}/api/telemetry`;
}

export function installGlobalReporting() {
  const onError = (event: ErrorEvent) => reportError('uncaught', event.error);
  const onRejection = (event: PromiseRejectionEvent) =>
    reportError('unhandled_rejection', event.reason);
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
  };
}
