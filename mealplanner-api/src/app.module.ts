import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { PlannerModule } from './planner/planner.module';
import { AuthGuard } from './auth/guards/auth.guard';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    // Loads mealplanner-api/.env into ConfigService (DATABASE_URL, PORT).
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    PlannerModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Protects every route by default; open ones opt out with @Public().
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
