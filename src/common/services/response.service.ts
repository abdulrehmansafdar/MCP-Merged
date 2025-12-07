import { Injectable, HttpStatus } from '@nestjs/common';
import { ApiResponse } from '../interfaces/api-response.interface.js';

@Injectable()
export class ResponseService {
  /**
   * Creates a success response
   */
  success<T>(data?: T, message = 'Success'): ApiResponse<T> {
    return {
      responseCode: HttpStatus.OK,
      data,
      message,
    };
  }

  /**
   * Creates a created response
   */
  created<T>(data?: T, message = 'Created successfully'): ApiResponse<T> {
    return {
      responseCode: HttpStatus.CREATED,
      data,
      message,
    };
  }

  /**
   * Creates a no content response
   */
  noContent(message = 'No content'): ApiResponse<null> {
    return {
      responseCode: HttpStatus.NO_CONTENT,
      message,
    };
  }

  /**
   * Creates a custom response with specific code
   */
  custom<T>(responseCode: number, message: string, data?: T): ApiResponse<T> {
    return {
      responseCode,
      data,
      message,
    };
  }

  /**
   * Creates an error response (though errors should typically be thrown as exceptions)
   */
  error(responseCode: number, message: string): ApiResponse<null> {
    return {
      responseCode,
      message,
    };
  }
}
