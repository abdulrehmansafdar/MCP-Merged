import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiResponse } from '../interfaces/api-response.interface.js';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // If it's an HttpException, let the HttpExceptionFilter handle it
    if (exception instanceof HttpException) {
      // This should not happen if filters are ordered correctly, but as a safety net
      this.logger.warn(
        'HttpException caught by GlobalExceptionFilter - this should not happen',
      );
      return;
    }

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';

    // Handle different types of non-HTTP exceptions
    if (exception instanceof Error) {
      message = exception.message || message;
      this.logger.error(
        `Global Exception: ${message} - ${request.method} ${request.url}`,
        exception.stack,
      );
    } else {
      this.logger.error(
        `Unknown Exception: ${request.method} ${request.url}`,
        exception,
      );
    }

    // Create universal error response
    const errorResponse: ApiResponse<null> = {
      responseCode: status,
      data: null,
      message,
    };

    response.status(status).json(errorResponse);
  }
}
