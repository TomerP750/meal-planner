import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthenticationModule } from '@nestjs/authentication';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { PlannerModule } from './planner/planner.module';
import { AuthModule } from './auth/auth.module';
import { envSchema } from './config/env.schemas';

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
    }),
    // Default limit per IP; stricter routes (sign-in) override it with @Throttle().
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    PlannerModule,
  ],
  controllers: [AppController],
  providers: [AppService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
