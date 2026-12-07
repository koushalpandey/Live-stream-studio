import "dotenv/config";
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { networkInterfaces } from 'node:os';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors();

  const port = Number(process.env.PORT) || 3000;

  await app.listen(port, '0.0.0.0');

  const interfaces = networkInterfaces();

  console.log('\n🚀 Server is running!');
  console.log(`Local:   http://localhost:${port}/api/v1`);

  for (const addresses of Object.values(interfaces)) {
    for (const address of addresses ?? []) {
      if (address.family === 'IPv4' && !address.internal) {
        console.log(`Network: http://${address.address}:${port}/api/v1`);
      }
    }
  }
}

bootstrap();
