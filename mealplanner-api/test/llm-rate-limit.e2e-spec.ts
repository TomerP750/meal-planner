import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { AuthDto } from '@mealplanner/shared';
import request from 'supertest';
import type { App } from 'supertest/types';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';
import { buildSignUpBody } from './fixtures/sign-up.fixture';

const LLM_REQUESTS_PER_HOUR = 2;

describe('LLM rate limit (e2e)', () => {
  let app: INestApplication<App>;

  // A fresh app per test also resets the in-memory request counts.
  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    await app.get(PrismaService).user.deleteMany();
    await app.get(RedisService).flushdb();
  });

  afterEach(async () => {
    await app.close();
  });

  async function signUpAndGetAccessToken(email: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/api/auth/sign-up')
      .send(buildSignUpBody(email));
    expect(response.status).toBe(201);
    return (response.body as AuthDto).accessToken;
  }

  // The empty body is counted by the limit and then refused with 400, so the LLM is never called.
  async function requestMealPlan(accessToken: string): Promise<number> {
    const response = await request(app.getHttpServer())
      .post('/api/planner/meal-plans')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({});
    return response.status;
  }

  async function useUpLimit(accessToken: string): Promise<void> {
    for (let count = 1; count <= LLM_REQUESTS_PER_HOUR; count++) {
      expect(await requestMealPlan(accessToken)).toBe(400);
    }
  }

  it('should answer 429 when a user has used up the limit', async () => {
    const accessToken = await signUpAndGetAccessToken('first@example.com');
    await useUpLimit(accessToken);

    expect(await requestMealPlan(accessToken)).toBe(429);
  });

  it('should not block a user when another user at the same IP address has used up the limit', async () => {
    const firstUserToken = await signUpAndGetAccessToken('first@example.com');
    const secondUserToken = await signUpAndGetAccessToken('second@example.com');
    await useUpLimit(firstUserToken);

    expect(await requestMealPlan(secondUserToken)).toBe(400);
  });
});
