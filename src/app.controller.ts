import {
  Controller,
  Get,
  Query,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { AppService } from './app.service';
import { ResponseService } from './common/services/response.service.js';
import { ApiResponse } from './common/interfaces/api-response.interface.js';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly responseService: ResponseService,
  ) {}

  @Get()
  getHello(): Promise<ApiResponse<string>> {
    const message = this.appService.getHello();
    return Promise.resolve(
      this.responseService.success(
        message,
        'Welcome message retrieved successfully',
      ),
    );
  }

  @Get('test-error')
  testError(@Query('type') type: string): never {
    switch (type) {
      case 'not-found':
        throw new NotFoundException('This resource was not found');
      case 'bad-request':
        throw new BadRequestException('Invalid request parameters');
      case 'runtime':
        throw new Error('This is a runtime error');
      default:
        throw new BadRequestException(
          'Valid error types: not-found, bad-request, runtime',
        );
    }
  }
}
