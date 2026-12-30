import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { REFRESH_TOKEN_FAMILY_LIFETIME_MS } from '../auth.constants';

const REVOKED_FLAG = '1';

// Saves the library's refresh-token records in Redis. The only code that touches these keys.
@Injectable()
export class RedisRefreshTokenStore implements RefreshTokenStore {
  private readonly keyPrefix = 'mealplanner:rt';

  constructor(
    private readonly redis: RedisService,
    storage: AuthenticationStorage,
  ) {
    // Replaces the library's in-memory store: from now on TokenService saves refresh tokens here.
    storage.registerSource({ refreshTokens: this });
  }

  /** The token's record, or undefined when the key doesn't exist. Used tokens are returned too: TokenService checks them. */
  async getRefreshToken(
    tokenId: string,
  ): Promise<RefreshTokenRecord | undefined> {
    const storedTokenFields = await this.redis.hgetall(
      this.buildRefreshTokenKey(tokenId),
    );
    // HGETALL answers {} for a missing key.
    if (!storedTokenFields.familyId) {
      return undefined;
    }

    const tokenRecord: RefreshTokenRecord = {
      id: tokenId,
      familyId: storedTokenFields.familyId,
      userId: storedTokenFields.userId,
      createdAt: new Date(Number(storedTokenFields.createdAt)),
      expiresAt: new Date(Number(storedTokenFields.expiresAt)),
      familyExpiresAt: new Date(Number(storedTokenFields.familyExpiresAt)),
    };
    // Optional fields stay absent, never null.
    if (storedTokenFields.usedAt) {
      tokenRecord.usedAt = new Date(Number(storedTokenFields.usedAt));
    }
    if (storedTokenFields.claims) {
      tokenRecord.claims = JSON.parse(storedTokenFields.claims) as Record<
        string,
        unknown
      >;
    }
    return tokenRecord;
  }

  /**
   * Saves a new token and adds its family to the user's sorted set, in one MULTI so all or nothing
   * is written. The token key lives until familyExpiresAt, not expiresAt: an expired or used token
   * must still be found, so a stolen old token is reported as reused instead of unknown.
   * Each save also drops the user's families that have ended, so the set holds live sign-ins only.
   */
  async saveRefreshToken(tokenRecord: RefreshTokenRecord): Promise<void> {
    const refreshTokenKey = this.buildRefreshTokenKey(tokenRecord.id);
    const userFamiliesKey = this.buildUserFamiliesKey(tokenRecord.userId);
    const familyExpiresAtMs = tokenRecord.familyExpiresAt.getTime();
    // The library's clock, not Redis's: the store must use the times TokenService gives it.
    const nowMs = tokenRecord.createdAt.getTime();

    const newTokenFields: Record<string, string | number> = {
      familyId: tokenRecord.familyId,
      userId: tokenRecord.userId,
      createdAt: tokenRecord.createdAt.getTime(),
      expiresAt: tokenRecord.expiresAt.getTime(),
      familyExpiresAt: familyExpiresAtMs,
    };
    if (tokenRecord.usedAt) {
      newTokenFields.usedAt = tokenRecord.usedAt.getTime();
    }
    if (tokenRecord.claims) {
      newTokenFields.claims = JSON.stringify(tokenRecord.claims);
    }

    const transactionResults = await this.redis
      .multi()
      .hset(refreshTokenKey, newTokenFields)
      .pexpireat(refreshTokenKey, familyExpiresAtMs)
      // Score = when the family ends, so ended families can be dropped by score.
      .zadd(userFamiliesKey, familyExpiresAtMs, tokenRecord.familyId)
      .zremrangebyscore(userFamiliesKey, '-inf', nowMs)
      // No live family ends later than now + its lifetime, so the set never expires too early,
      // even when an older family refreshes after a newer one started.
      .pexpireat(userFamiliesKey, nowMs + REFRESH_TOKEN_FAMILY_LIFETIME_MS)
      .exec();
    this.throwIfTransactionFailed(transactionResults);
  }

  async markRefreshTokenUsed(tokenId: string, at: Date): Promise<boolean> {
    const refreshTokenKey = this.buildRefreshTokenKey(tokenId);
    const isTokenStored = (await this.redis.exists(refreshTokenKey)) === 1;
    if (!isTokenStored) {
      return false;
    }
    // HSETNX is atomic: of two requests with the same token, only one sets usedAt.
    const fieldsSetCount = await this.redis.hsetnx(
      refreshTokenKey,
      'usedAt',
      at.getTime(),
    );
    return fieldsSetCount === 1;
  }

  /**
   * Marks the family revoked. A flag on the family, not on each token, so tokens of the
   * family saved after this call are refused too. Idempotent: revoking twice just rewrites the flag.
   */
  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.revokeFamilies([familyId]);
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    // EXISTS answers 1 if the revoked flag is there, 0 if not.
    const revokedFlagCount = await this.redis.exists(
      this.buildRevokedFamilyKey(familyId),
    );
    return revokedFlagCount === 1;
  }

  /**
   * Revokes every family the user has now (sign out everywhere, password reset).
   * Families started after this call are not affected, as the library expects.
   */
  async revokeUserRefreshTokens(userId: string): Promise<void> {
    const familyIds = await this.redis.zrange(
      this.buildUserFamiliesKey(userId),
      0,
      -1,
    );
    await this.revokeFamilies(familyIds);
  }

  // tokenId is the SHA-256 of the token, computed by the library: the raw token never reaches Redis.
  private buildRefreshTokenKey(tokenId: string): string {
    return `${this.keyPrefix}:${tokenId}`;
  }

  private buildUserFamiliesKey(userId: string): string {
    return `${this.keyPrefix}:user:${userId}`;
  }

  private buildRevokedFamilyKey(familyId: string): string {
    return `${this.keyPrefix}:family:${familyId}:revoked`;
  }

  // The one place that writes revoked flags, in one MULTI. A family revoked now ends within
  // its lifetime, so the flag is never needed longer.
  private async revokeFamilies(familyIds: string[]): Promise<void> {
    if (familyIds.length === 0) {
      return;
    }
    const transaction = this.redis.multi();
    for (const familyId of familyIds) {
      transaction.set(
        this.buildRevokedFamilyKey(familyId),
        REVOKED_FLAG,
        'PX',
        REFRESH_TOKEN_FAMILY_LIFETIME_MS,
      );
    }
    this.throwIfTransactionFailed(await transaction.exec());
  }

  // exec() resolves null when the transaction was aborted, and reports each command's error in its result.
  private throwIfTransactionFailed(
    transactionResults: [Error | null, unknown][] | null,
  ): void {
    if (!transactionResults) {
      throw new Error('Redis transaction was aborted');
    }
    const failedCommand = transactionResults.find(([error]) => error);
    if (failedCommand?.[0]) {
      throw failedCommand[0];
    }
  }
}
