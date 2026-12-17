import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';
import { buildSignUpBody, TEST_PASSWORD } from './fixtures/sign-up.fixture';

const REFRESH_COOKIE_NAME = 'refresh_token';
const TEST_EMAIL = 'user@example.com';
// The sign-in route allows 5 attempts per email in 15 minutes.
const SIGN_IN_ATTEMPTS_PER_ACCOUNT = 5;

// What sign-up, sign-in and refresh return: the access token and the user, never the refresh token or password hash.
const EXPECTED_AUTH_RESPONSE = {
  accessToken: expect.any(String),
  user: {
    id: expect.any(String),
    firstName: expect.any(String),
    lastName: expect.any(String),
    email: TEST_EMAIL,
    avatarUrl: null,
    role: expect.any(String),
    createdAt: expect.any(String),
    updatedAt: expect.any(String),
  },
};

/** The `refresh_token=...` pair from a response's Set-Cookie header, ready to send back as a Cookie header. */
function extractRefreshCookie(response: request.Response): string {
  const setCookieHeader = response.headers['set-cookie'] as string[] | string | undefined;
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader ?? ''];
  const refreshCookie = cookies.find((cookie) => cookie.startsWith(`${REFRESH_COOKIE_NAME}=`));
  if (!refreshCookie) {
    throw new Error('The response set no refresh_token cookie');
  }
  return refreshCookie.split(';')[0];
}

/** Whether the response tells the browser to delete the refresh cookie (empty value, expired). */
function clearsRefreshCookie(response: request.Response): boolean {
  const setCookieHeader = response.headers['set-cookie'] as string[] | string | undefined;
  const cookies = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader ?? ''];
  return cookies.some(
    (cookie) => cookie.startsWith(`${REFRESH_COOKIE_NAME}=;`) && cookie.includes('Expires=Thu, 01 Jan 1970'),
  );
}

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let redis: RedisService;

  // A fresh app per test also resets the in-memory rate limiter, so one test's attempts never count in another.
  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    // E2E tests don't run main.ts, so they add the same cookie parser it does.
    app.use(cookieParser());
    await app.init();

    prisma = app.get(PrismaService);
    redis = app.get(RedisService);
    // Profile rows are deleted with their user (onDelete: Cascade).
    await prisma.user.deleteMany();
    await redis.flushdb();
  });

  afterEach(async () => {
    await app.close();
  });

  function signUp(email = TEST_EMAIL) {
    return request(app.getHttpServer()).post('/api/auth/sign-up').send(buildSignUpBody(email));
  }

  function signIn(email = TEST_EMAIL, password = TEST_PASSWORD) {
    return request(app.getHttpServer()).post('/api/auth/sign-in').send({ email, password });
  }

  function refresh(refreshCookie?: string) {
    const refreshRequest = request(app.getHttpServer()).post('/api/auth/refresh');
    return refreshCookie ? refreshRequest.set('Cookie', refreshCookie) : refreshRequest;
  }

  function signOut(refreshCookie?: string) {
    const signOutRequest = request(app.getHttpServer()).post('/api/auth/sign-out');
    return refreshCookie ? signOutRequest.set('Cookie', refreshCookie) : signOutRequest;
  }

  describe('POST /api/auth/sign-up', () => {
    it('creates the account, returns an access token with the user and sets the refresh cookie', async () => {
      const response = await signUp();

      expect(response.status).toBe(201);
      expect(response.body).toEqual(EXPECTED_AUTH_RESPONSE);

      const setCookie = (response.headers['set-cookie'] as unknown as string[]).join(';');
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('Secure');
      expect(setCookie).toContain('SameSite=Strict');
      expect(setCookie).toContain('Path=/api/auth');
    });

    it('rejects an email that is already registered with 409', async () => {
      await signUp();

      const response = await signUp();

      expect(response.status).toBe(409);
    });

    it('rejects an invalid body with 400 and creates no user', async () => {
      const body = buildSignUpBody('not-an-email');

      const response = await request(app.getHttpServer()).post('/api/auth/sign-up').send(body);

      expect(response.status).toBe(400);
      expect(await prisma.user.count()).toBe(0);
    });
  });

  describe('POST /api/auth/sign-in', () => {
    beforeEach(async () => {
      await signUp();
    });

    it('signs in with the right password', async () => {
      const response = await signIn();

      expect(response.status).toBe(200);
      expect(response.body).toEqual(EXPECTED_AUTH_RESPONSE);
      expect(extractRefreshCookie(response)).toMatch(/^refresh_token=.+/);
    });

    it('accepts the email with different case and surrounding spaces', async () => {
      const response = await signIn('  USER@Example.com ');

      expect(response.status).toBe(200);
    });

    it('answers a wrong password and an unknown email the same way, so neither reveals which emails exist', async () => {
      const wrongPassword = await signIn(TEST_EMAIL, 'wrong-password');
      const unknownEmail = await signIn('nobody@example.com');

      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
    });

    it('blocks an account with 429 after too many sign-in attempts', async () => {
      for (let attempt = 1; attempt <= SIGN_IN_ATTEMPTS_PER_ACCOUNT; attempt++) {
        const response = await signIn(TEST_EMAIL, 'wrong-password');
        expect(response.status).toBe(401);
      }

      const blockedAttempt = await signIn();

      expect(blockedAttempt.status).toBe(429);
    });
  });

  describe('GET /api/users/me (protected route)', () => {
    it('rejects a request without an access token with 401', async () => {
      const response = await request(app.getHttpServer()).get('/api/users/me');

      expect(response.status).toBe(401);
    });

    it('rejects a malformed access token with 401', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/users/me')
        .set('Authorization', 'Bearer not-a-real-token');

      expect(response.status).toBe(401);
    });

    it('returns the signed-in user, without the password hash', async () => {
      const { body } = await signUp();

      const response = await request(app.getHttpServer())
        .get('/api/users/me')
        .set('Authorization', `Bearer ${body.accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.email).toBe(TEST_EMAIL);
      expect(response.body).not.toHaveProperty('passwordHash');
    });
  });

  describe('POST /api/auth/refresh', () => {
    let signUpCookie: string;

    beforeEach(async () => {
      signUpCookie = extractRefreshCookie(await signUp());
    });

    it('returns a new access token and rotates the refresh cookie', async () => {
      const response = await refresh(signUpCookie);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(EXPECTED_AUTH_RESPONSE);
      expect(extractRefreshCookie(response)).not.toBe(signUpCookie);
    });

    it('treats a reused refresh token as theft: refuses it, clears the cookie and ends the whole sign-in', async () => {
      const secondCookie = extractRefreshCookie(await refresh(signUpCookie));

      const reuse = await refresh(signUpCookie);

      expect(reuse.status).toBe(401);
      expect(clearsRefreshCookie(reuse)).toBe(true);
      // The newer token belongs to the same family, so it is revoked too.
      expect((await refresh(secondCookie)).status).toBe(401);
    });

    it('rejects a request without the refresh cookie with 401', async () => {
      const response = await refresh();

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/auth/sign-out', () => {
    let signUpCookie: string;

    beforeEach(async () => {
      signUpCookie = extractRefreshCookie(await signUp());
    });

    it('revokes the refresh token and clears the cookie', async () => {
      const response = await signOut(signUpCookie);

      expect(response.status).toBe(204);
      expect(clearsRefreshCookie(response)).toBe(true);
      expect((await refresh(signUpCookie)).status).toBe(401);
    });

    // Uses the user the beforeEach created; the laptop and phone sign in on their own.
    it('signs out only this device: another sign-in of the same user keeps working', async () => {
      const laptopCookie = extractRefreshCookie(await signIn());
      const phoneCookie = extractRefreshCookie(await signIn());

      const signOutResponse = await signOut(laptopCookie);

      expect(signOutResponse.status).toBe(204);
      expect((await refresh(laptopCookie)).status).toBe(401); // laptop: signed out
      expect((await refresh(phoneCookie)).status).toBe(200); // phone: still signed in
    });

    it('answers 204 without a cookie too, so the response reveals nothing', async () => {
      const response = await signOut();

      expect(response.status).toBe(204);
    });
  });

  describe('Redis refresh-token store', () => {
    it('keeps only a hash of the refresh token and records the sign-in in the user set', async () => {
      const refreshCookie = extractRefreshCookie(await signUp());
      // Everything after the first '=' is the value (a token can contain '=' too); Express URL-encodes it.
      const rawRefreshToken = decodeURIComponent(refreshCookie.slice(refreshCookie.indexOf('=') + 1));
      const user = await prisma.user.findUniqueOrThrow({ where: { email: TEST_EMAIL } });

      const userFamilyIds = await redis.zrange(`mealplanner:rt:user:${user.id}`, 0, -1);
      expect(userFamilyIds).toHaveLength(1);

      const storedKeys = await redis.keys('mealplanner:rt:*');
      expect(storedKeys.some((key) => key.includes(rawRefreshToken))).toBe(false);
    });
  });
});
