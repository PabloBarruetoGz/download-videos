import { Global, Injectable, LoggerService, Module, OnApplicationShutdown } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';

export const requestContext = new AsyncLocalStorage<{ requestId: string }>();

// Keep only source locations. Error messages and stack arguments may contain URLs or credentials.
export function errorDetails(error: unknown) {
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
              /(?:^|[\\/ (])([A-Za-z0-9_.-]+\.(?:ts|js)):(\d+):(\d+)\)?\s*$/,
            );
            return match ? [`${match[1]}:${match[2]}:${match[3]}`] : [];
          })
          .slice(0, 12)
      : [];
  const code =
    error &&
    typeof error === 'object' &&
    'code' in error &&
    typeof error.code === 'string' &&
    /^(ENOENT|EACCES|ENOSPC|EIO|ECONNREFUSED|ETIMEDOUT|ECONNRESET|EPIPE)$/.test(error.code)
      ? error.code
      : undefined;
  return { errorName: name, frames, ...(code ? { errorCode: code } : {}) };
}

type Fields = Record<string, string | number | boolean | string[] | undefined>;
type Event = Fields & {
  _time: string;
  service: string;
  environment: string;
  version: string;
  level: string;
  event: string;
};

@Injectable()
export class Diagnostics implements LoggerService, OnApplicationShutdown {
  private readonly queue: Event[] = [];
  private readonly token = process.env.AXIOM_TOKEN?.trim();
  private readonly dataset = process.env.AXIOM_DATASET?.trim();
  private readonly domain = process.env.AXIOM_DOMAIN?.trim() || 'us-east-1.aws.edge.axiom.co';
  private readonly enabled =
    !!this.token &&
    !!this.dataset &&
    /^(us-east-1|eu-central-1)\.aws\.edge\.axiom\.co$/.test(this.domain);
  private readonly timer = setInterval(() => void this.flush(), 2000).unref();
  private sending?: Promise<void>;
  private lastWarning = 0;
  private dropped = 0;

  get remoteConfigured() {
    return this.enabled;
  }

  constructor() {
    if ((this.token || this.dataset) && !this.enabled) {
      process.stderr.write('Axiom configuration incomplete or invalid; remote logging disabled.\n');
    }
  }

  emit(level: string, event: string, fields: Fields = {}) {
    const record: Event = {
      ...fields,
      _time: new Date().toISOString(),
      service: 'download-videos-api',
      environment: process.env.DV_ENVIRONMENT || process.env.NODE_ENV || 'development',
      version: process.env.DV_VERSION || 'development',
      level,
      event,
      ...(requestContext.getStore() ?? {}),
    };
    if (level === 'error' || level === 'warn') {
      const signature = [
        event,
        fields.errorName,
        fields.errorCode,
        fields.stage,
        fields.reason,
        fields.operation,
        fields.status,
        ...(Array.isArray(fields.frames) ? fields.frames : []),
      ];
      record.fingerprint = createHash('sha256')
        .update(JSON.stringify(signature))
        .digest('hex')
        .slice(0, 16);
    }
    const line = JSON.stringify(record);
    (level === 'error' || level === 'warn' ? process.stderr : process.stdout).write(line + '\n');
    if (!this.enabled) return;
    if (this.queue.length >= 1000) {
      this.queue.shift();
      this.dropped++;
    }
    this.queue.push(record);
    if (this.queue.length >= 50) void this.flush();
  }

  // Nest framework messages may contain request data. Record their context and severity.
  log(_message: unknown, context?: string) {
    this.framework('info', context);
  }
  warn(_message: unknown, context?: string) {
    this.framework('warn', context);
  }
  error(message: unknown, ...args: unknown[]) {
    const context = args.at(-1);
    this.emit('error', 'framework.error', {
      context: typeof context === 'string' && /^[\w.-]{1,80}$/.test(context) ? context : 'Nest',
      ...(message instanceof Error
        ? errorDetails(message)
        : typeof args[0] === 'string' && args[0].includes('\n')
          ? errorDetails(Object.assign(new Error(), { stack: args[0] }))
          : {}),
    });
  }
  debug(_message: unknown, context?: string) {
    this.framework('debug', context);
  }
  verbose(_message: unknown, context?: string) {
    this.framework('debug', context);
  }
  fatal(_message: unknown, context?: string) {
    this.framework('error', context);
  }
  private framework(level: string, context?: string) {
    this.emit(level, 'framework.log', {
      context: context && /^[\w.-]{1,80}$/.test(context) ? context : 'Nest',
    });
  }

  async flush(): Promise<void> {
    if (this.sending) return this.sending;
    if (!this.enabled || !this.queue.length) return;
    const batch = this.queue.splice(0, 100);
    this.sending = (async () => {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await fetch(
            `https://${this.domain}/v1/ingest/${encodeURIComponent(this.dataset!)}`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${this.token}`,
                'Content-Type': 'application/x-ndjson',
              },
              body: batch.map((item) => JSON.stringify(item)).join('\n') + '\n',
              signal: AbortSignal.timeout(5000),
            },
          );
          if (response.ok) {
            const result = (await response.json()) as { failed?: number };
            if (result.failed === 0) return;
            this.dropped += result.failed || batch.length;
            this.warnDelivery('partial rejection');
            return;
          }
          if (response.status < 500 && response.status !== 429) {
            this.dropped += batch.length;
            this.warnDelivery(`HTTP ${response.status}`);
            return;
          }
        } catch {
          /* Retry transient network failures. */
        }
        if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
      }
      this.dropped += batch.length;
      this.warnDelivery('network or server failure');
    })().finally(() => {
      this.sending = undefined;
    });
    return this.sending;
  }

  private warnDelivery(reason: string) {
    if (Date.now() - this.lastWarning > 30000) {
      this.lastWarning = Date.now();
      process.stderr.write(`Axiom delivery failed (${reason}); dropped events: ${this.dropped}.\n`);
    }
  }

  async onApplicationShutdown() {
    clearInterval(this.timer);
    if (this.sending) await this.sending;
    while (this.queue.length) await this.flush();
  }
}

@Global()
@Module({ providers: [Diagnostics], exports: [Diagnostics] })
export class DiagnosticsModule {}
