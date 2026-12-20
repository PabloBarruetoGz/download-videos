import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { Diagnostics, errorDetails, requestContext } from '../../observability/diagnostics';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly diagnostics: Diagnostics) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    if (status >= 500) {
      this.diagnostics.emit('error', 'http.exception', { status, ...errorDetails(exception) });
    }
    if (response.headersSent || response.destroyed) {
      if (!response.destroyed) response.destroy();
      return;
    }
    const message = exception instanceof HttpException ? exception.message : 'Unexpected server error';
    response.status(status).json({
      statusCode: status, message, timestamp: new Date().toISOString(),
      requestId: requestContext.getStore()?.requestId,
    });
  }
}
