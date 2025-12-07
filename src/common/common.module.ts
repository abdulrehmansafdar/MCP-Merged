import { Module } from '@nestjs/common';
import { ResponseService } from './services/response.service.js';
import { HttpExceptionFilter } from './filters/http-exception.filter.js';
import { GlobalExceptionFilter } from './filters/global-exception.filter.js';

@Module({
  providers: [ResponseService, HttpExceptionFilter, GlobalExceptionFilter],
  exports: [ResponseService, HttpExceptionFilter, GlobalExceptionFilter],
})
export class CommonModule {}
