import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.use(helmet());
  app.enableCors({ origin: config.get<string>('WEB_URL', 'http://localhost:3000'), credentials: true });
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();

  const swaggerConfig = new DocumentBuilder()
    .setTitle('JOB1838 API')
    .setDescription('Persian-first Human Capital & Talent Development Platform — Phase 1')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swaggerConfig));

  // Render (and most PaaS) inject PORT; API_PORT wins when explicitly set.
  const port = Number(config.get('API_PORT') ?? config.get('PORT') ?? 4000);
  await app.listen(port);
  console.log(`JOB1838 API listening on http://localhost:${port}/api/v1 (docs: /api/docs)`);
}

void bootstrap();
