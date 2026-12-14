import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { minutes, normalizeIp, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthenticationModule } from '@nestjs/authentication';
import { PrismaModule } from './prisma/prisma.module';
import { PrismaExceptionFilter } from './prisma/prisma-exception.filter';
import { RedisModule } from './redis/redis.module';
import { UsersModule } from './users/users.module';
import { PlannerModule } from './planner/planner.module';
import { AuthModule } from './auth/auth.module';
import { REFRESH_TOKEN_FAMILY_LIFETIME_MS, REFRESH_TOKEN_LIFETIME_MS } from './auth/auth.constants';
import { envSchema } from './config/env.schemas';
import { accountEmail } from './common/throttling';

@Module({
  imports: [
    // Loads mealplanner-api/.env and refuses to start if it doesn't match envSchema.
    // Must stay first: AuthenticationModule below reads JWT_SECRET from process.env.
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    // Its global guard protects every route; open ones opt out with @Public().
    AuthenticationModule.forRoot({
      accessToken: {
        key: process.env.JWT_SECRET!,
        issuer: 'mealplanner-api',
        audience: 'mealplanner-web',
        ttl: '15m',
      },
      refreshToken: { ttl: REFRESH_TOKEN_LIFETIME_MS, absoluteTtl: REFRESH_TOKEN_FAMILY_LIFETIME_MS },
    }),
    ThrottlerModule.forRoot([
      // Per IP address, on every route.
      { name: 'default', ttl: minutes(1), limit: 100 },
      // Per email and IP address, wherever the request body names an account.
      {
        name: 'account',
        ttl: minutes(15),
        limit: 5,
        skipIf: (context) => !accountEmail(context.switchToHttp().getRequest()),
        getTracker: (req) => `${accountEmail(req)}|${normalizeIp(req.ip ?? '')}`,
      },
    ]),
    PrismaModule,
    RedisModule,
    AuthModule,
    UsersModule,
    PlannerModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
