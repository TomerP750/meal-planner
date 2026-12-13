import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // Fills request.cookies, where sign-out and refresh read the refresh token.
  app.use(cookieParser());
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
