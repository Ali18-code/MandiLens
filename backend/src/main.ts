import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import * as express from 'express';
import { join } from 'path';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { securityAndTracingMiddleware } from './common/middleware/security-headers.middleware';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  app.use(express.json({ limit: '6mb' }));
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));
  app.use(securityAndTracingMiddleware);
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();

  app.enableCors({
    origin: configService.get<string>('CORS_ORIGIN', 'http://localhost:5173'),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  const port = Number(configService.get<string>('PORT', '3000'));
  await app.listen(port);
  logger.log(`MandiLens API running on http://localhost:${port}/api/v1`);
  logger.log(`Interactive API Docs: http://localhost:${port}/api/v1/docs`);
}

void bootstrap();
