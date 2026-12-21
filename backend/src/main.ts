import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import {DocumentBuilder,SwaggerModule} from '@nestjs/swagger';

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();

  app.useGlobalPipes(
    new ValidationPipe(
      {
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      }
    ),
  )
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Dynamic Survey Engine API')
    .setDescription(
      'REST API for creating surveys, managing questions, enforcing loop-free skip rules via DFS, and evaluating live survey flow.',
    )
    .setVersion('1.0')
    .build();

  const documentFactory = () =>
    SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, documentFactory);
    await app.listen(process.env.PORT ?? 3000, '0.0.0.0');

}
await bootstrap();

