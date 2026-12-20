import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { Diagnostics, requestContext } from './diagnostics';

export function requestLogging(diagnostics: Diagnostics) {
  return (request: Request, response: Response, next: NextFunction) => {
    const requestId = randomUUID();
    const start = performance.now();
    response.setHeader('X-Request-Id', requestId);
    requestContext.run({ requestId }, () => {
      let logged = false;
      const record = () => {
        if (logged) return;
        logged = true;
        const status = response.statusCode;
        // Use the registered route only. The raw URL and query can contain private links.
        const route =
          typeof request.route?.path === 'string'
            ? request.route.path
            : request.path === '/health'
              ? '/health'
              : 'unmatched';
        requestContext.run({ requestId }, () =>
          diagnostics.emit(
            status >= 500 ? 'error' : status >= 400 || !response.writableFinished ? 'warn' : 'info',
            'http.request',
            {
              method: request.method,
              route,
              status,
              durationMs: Math.round(performance.now() - start),
              aborted: !response.writableFinished,
            },
          ),
        );
      };
      response.once('finish', record);
      response.once('close', record);
      next();
    });
  };
}
