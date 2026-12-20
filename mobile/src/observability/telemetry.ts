import { sendTelemetry } from './transport';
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
  if (Date.now() - windowStart > 60000) {
    windowStart = Date.now();
    count = 0;
  }
  if (++count > 20) return;
  sendTelemetry('', { source: 'mobile', operation, ...details(error) });
}


type ErrorHandler = (error: Error, fatal?: boolean) => void;
type ErrorUtilsType = {
  getGlobalHandler(): ErrorHandler;
  setGlobalHandler(handler: ErrorHandler): void;
};

export function installGlobalReporting() {
  // React Native exposes ErrorUtils in development and production JS runtimes.
  const runtime = globalThis as typeof globalThis & { ErrorUtils?: ErrorUtilsType };
  const utils = runtime.ErrorUtils;
  if (!utils) return () => {};
  const previous = utils.getGlobalHandler();
  const handler: ErrorHandler = (error, fatal) => {
    reportError('uncaught', error);
    previous(error, fatal);
  };
  utils.setGlobalHandler(handler);
  return () => {
    if (utils.getGlobalHandler() === handler) utils.setGlobalHandler(previous);
  };
}
