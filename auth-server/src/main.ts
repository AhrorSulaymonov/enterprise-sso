import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { DataSource } from 'typeorm';
import { seedInitialData } from './seeds/initial-data.seed';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.use(cookieParser());

  app.enableCors({
    origin: [
      'http://localhost:3000', // SSO Portal
      'http://localhost:3001', // ERP Backend
      'http://localhost:5001', // ERP Frontend
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.setGlobalPrefix('api');

  // Seed initial data if needed
  const dataSource = app.get(DataSource);
  const systemCount = await dataSource.getRepository('System').count();
  if (systemCount === 0) {
    await seedInitialData(dataSource);
  }

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`🚀 Auth Server running on http://localhost:${port}`);
}

bootstrap();
