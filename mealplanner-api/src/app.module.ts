import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { AuthenticationGuard } from '@nestjs/authentication';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { StorageModule } from '@nestjs/storage';
import {
  minutes,
  normalizeIp,
  ThrottlerGuard,
  ThrottlerModule,
} from '@nestjs/throttler';
import { envSchema } from './config/env.schemas';
import { AiExceptionFilter } from './common/filters/ai-exception.filter';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { accountEmail, llmThrottler } from './common/throttling';
import { PrismaModule } from './infrastructure/database/prisma.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { createStorageOptions } from './infrastructure/storage/storage.config';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { FoodsModule } from './modules/foods/foods.module';
import { PlannerSettingsModule } from './modules/planner-settings/planner-settings.module';
import { BodyMeasurementsModule } from './modules/body-measurements/body-measurements.module';
import { MealPlansModule } from './modules/meal-plans/meal-plans.module';

@Module({
  imports: [
    // Loads .env.<NODE_ENV> (set by the npm scripts) and refuses to start if it doesn't
    // match envSchema.
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env.${process.env.NODE_ENV}`,
      validationSchema: envSchema,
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
        getTracker: (req) =>
          `${accountEmail(req)}|${normalizeIp(req.ip ?? '')}`,
      },
      // Per user, only on routes marked @LlmRateLimit() (each makes a paid LLM call).
      llmThrottler,
    ]),
    PrismaModule,
    RedisModule,
    StorageModule.forRootAsync({
      inject: [ConfigService],
      useFactory: createStorageOptions,
    }),
    AuthModule,
    UsersModule,
    FoodsModule,
    PlannerSettingsModule,
    BodyMeasurementsModule,
    MealPlansModule,
  ],
  providers: [
    // Guards run in this order. Signing in comes first, so the LLM limit knows the user.
    // It protects every route in the app; open ones opt out with @Public().
    { provide: APP_GUARD, useExisting: AuthenticationGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: PrismaExceptionFilter },
    { provide: APP_FILTER, useClass: AiExceptionFilter },
    // Validates every @Body/@Query/@Param that names a schema ({ schema: ... }), answering
    // 400 when it fails. Registered here, not in main.ts, so e2e tests get it too.
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
  ],
})
export class AppModule {}
