import { Module } from '@nestjs/common';
import { FoodsModule } from '../foods/foods.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuth } from './providers/jwt-auth.provider';
import { RefreshTokenCookieHelper } from './refresh-token-cookie.helper';
import { RedisRefreshTokenStore } from './stores/redis-refresh-token.store';

@Module({
  imports: [UsersModule, FoodsModule],
  controllers: [AuthController],
  providers: [AuthService, RefreshTokenCookieHelper, RedisRefreshTokenStore, JwtAuth],
})
export class AuthModule {}
