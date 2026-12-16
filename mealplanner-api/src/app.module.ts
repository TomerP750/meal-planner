import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { minutes, normalizeIp, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthenticationModule } from '@nestjs/authentication';
import { envSchema } from './config/env.schemas';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { accountEmail, llmThrottler } from './common/throttling';
import { PrismaModule } from './infrastructure/database/prisma.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { REFRESH_TOKEN_FAMILY_LIFETIME_MS, REFRESH_TOKEN_LIFETIME_MS } from './modules/auth/auth.constants';
import { UsersModule } from './modules/users/users.module';
import { FoodsModule } from './modules/foods/foods.module';
import { PlannerSettingsModule } from './modules/planner-settings/planner-settings.module';
import { BodyMeasurementsModule } from './modules/body-measurements/body-measurements.module';
import { MealPlansModule } from './modules/meal-plans/meal-plans.module';

@Module({
  imports: [
    // Loads .env.<NODE_ENV> (set by the npm scripts) and refuses to start if it doesn't
    // match envSchema. Must stay first: AuthenticationModule below reads JWT_SECRET from process.env.
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env.${process.env.NODE_ENV}`,
      validationSchema: envSchema,
    }),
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
      // Per user, only on routes marked @LlmRateLimit() (each makes a paid LLM call).
      llmThrottler,
    ]),
    PrismaModule,
    RedisModule,
    AuthModule,
    UsersModule,
    FoodsModule,
    PlannerSettingsModule,
    BodyMeasurementsModule,
    MealPlansModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
  ],
})
export class AppModule {}
