import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ExpressAdapter } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import type { Env } from './config/env.schemas';

async function bootstrap() {
  // Explicit adapter: in the npm workspace, @nestjs/core (root node_modules) cannot find
  // @nestjs/platform-express (mealplanner-api/node_modules) when it looks it up by itself.
  const app = await NestFactory.create(AppModule, new ExpressAdapter());
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.enableCors({
    // Exact origin, not '*': browsers reject '*' when cookies are sent.
    origin: config.get('WEB_ORIGIN', { infer: true }),
    // Adds Access-Control-Allow-Credentials: true, so the refresh cookie travels.
    credentials: true,
  });

  // Fills request.cookies, where sign-out and refresh read the refresh token.
  app.use(cookieParser());
  await app.listen(config.get('PORT', { infer: true }));
}
bootstrap();
