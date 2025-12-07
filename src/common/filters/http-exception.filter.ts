import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiResponse } from '../interfaces/api-response.interface.js';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // Extract message from different response formats
    let message: string;
    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
    } else if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null
    ) {
      const responseObj = exceptionResponse as any;
      if (Array.isArray(responseObj.message)) {
        // Validation errors typically come as array
        message = responseObj.message.join(', ');
      } else if (responseObj.message) {
        message = responseObj.message;
      } else if (responseObj.error) {
        message = responseObj.error;
      } else {
        message = 'An error occurred';
      }
    } else {
      message = 'An error occurred';
    }

    // Create universal error response
    const errorResponse: ApiResponse<null> = {
      responseCode: status,
      data: null,
      message,
    };

    // Log error for debugging
    this.logger.error(
      `HTTP Exception: ${status} - ${message} - ${request.method} ${request.url}`,
      exception.stack,
    );

    response.status(status).json(errorResponse);
  }
}
