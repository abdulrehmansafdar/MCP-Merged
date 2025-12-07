import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global settings
  app.setGlobalPrefix('api');
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe());

  // Global exception filters (more specific first)
  app.useGlobalFilters(new GlobalExceptionFilter(), new HttpExceptionFilter());

  // Read env for PORT and check JWT_SECRET presence
  const port = parseInt(process.env.PORT ?? '3000', 10);
  if (!process.env.JWT_SECRET) {
    console.warn(
      'JWT_SECRET is not set. Using default fallback; set JWT_SECRET in production.',
    );
  }

  await app.listen(port);
  console.log(`Server running on http://localhost:${port}/api`);
}
bootstrap();
