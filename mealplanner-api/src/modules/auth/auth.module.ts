import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import type { Env } from '../../config/env.schemas';
import { FoodsModule } from '../foods/foods.module';
import { MealPlansModule } from '../meal-plans/meal-plans.module';
import { UsersModule } from '../users/users.module';
import {
  REFRESH_TOKEN_FAMILY_LIFETIME_MS,
  REFRESH_TOKEN_LIFETIME_MS,
} from './auth.constants';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuth } from './providers/jwt-auth.provider';
import { RefreshTokenCookieHelper } from './refresh-token-cookie.helper';
import { RedisRefreshTokenStore } from './stores/redis-refresh-token.store';

@Module({
  imports: [
    // Global by default, so TokenService is available to every module.
    // forRootAsync, not forRoot: ConfigModule.forRoot loads the env file asynchronously, so
    // process.env.JWT_SECRET is still empty while module imports are being built.
    AuthenticationModule.forRootAsync({
      // AppModule registers the guard, because it must run before the rate limit.
      globalGuard: false,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('JWT_SECRET', { infer: true }),
          issuer: 'mealplanner-api',
          audience: 'mealplanner-web',
          ttl: '15m',
        },
        refreshToken: {
          ttl: REFRESH_TOKEN_LIFETIME_MS,
          absoluteTtl: REFRESH_TOKEN_FAMILY_LIFETIME_MS,
        },
      }),
    }),
    UsersModule,
    FoodsModule,
    // Starting a demo makes sure the demo user has a plan for this week.
    MealPlansModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    RefreshTokenCookieHelper,
    RedisRefreshTokenStore,
    JwtAuth,
  ],
})
export class AuthModule {}
