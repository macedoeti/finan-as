import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const request = host.switchToHttp().getRequest<Request>();
    const response = host.switchToHttp().getResponse<Response>();
    const requestId = request.requestId;
    const path = request.originalUrl ?? request.url;
    const method = request.method;

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const message =
        typeof payload === 'string'
          ? payload
          : (payload as { message?: string | string[] }).message ?? 'Request error';

      this.logger.warn(
        JSON.stringify({
          requestId,
          method,
          path,
          statusCode: status,
          error: message,
        }),
      );

      response.status(status).json({
        statusCode: status,
        error: typeof payload === 'string' ? payload : payload,
        method,
        path,
        requestId,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    this.logger.error(
      JSON.stringify({
        requestId,
        method,
        path,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        error: exception instanceof Error ? exception.message : 'Unknown error',
      }),
      exception instanceof Error ? exception.stack : undefined,
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal server error',
      method,
      path,
      requestId,
      timestamp: new Date().toISOString(),
    });
  }
}
