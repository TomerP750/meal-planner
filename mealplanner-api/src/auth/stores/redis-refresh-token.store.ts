import { Injectable } from '@nestjs/common';

// Saves the library's refresh-token records in Redis. The only code that touches these keys.
@Injectable()
export class RedisRefreshTokenStore {
  // Redis key layout: mealplanner:rt:{id}, mealplanner:rt:family:{familyId}, mealplanner:rt:user:{userId}.
  private readonly keyPrefix = 'mealplanner:rt';
  private readonly familyKeyPrefix = `${this.keyPrefix}:family`;
  private readonly userKeyPrefix = `${this.keyPrefix}:user`;
}
