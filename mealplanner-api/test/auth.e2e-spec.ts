import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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
  const setCookieHeader = response.headers['set-cookie'] as
    string[] | string | undefined;
  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : [setCookieHeader ?? ''];
  const refreshCookie = cookies.find((cookie) =>
    cookie.startsWith(`${REFRESH_COOKIE_NAME}=`),
  );
  if (!refreshCookie) {
    throw new Error('The response set no refresh_token cookie');
  }
  return refreshCookie.split(';')[0];
}

/** Whether the response tells the browser to delete the refresh cookie (empty value, expired). */
function clearsRefreshCookie(response: request.Response): boolean {
  const setCookieHeader = response.headers['set-cookie'] as
    string[] | string | undefined;
  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : [setCookieHeader ?? ''];
  return cookies.some(
    (cookie) =>
      cookie.startsWith(`${REFRESH_COOKIE_NAME}=;`) &&
      cookie.includes('Expires=Thu, 01 Jan 1970'),
  );
}

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let redis: RedisService;

  // A fresh app per test also resets the in-memory rate limiter, so one test's attempts never count in another.
  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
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
    return request(app.getHttpServer())
      .post('/api/auth/sign-up')
      .send(buildSignUpBody(email));
  }

  function signIn(email = TEST_EMAIL, password = TEST_PASSWORD) {
    return request(app.getHttpServer())
      .post('/api/auth/sign-in')
      .send({ email, password });
  }

  function refresh(refreshCookie?: string) {
    const refreshRequest = request(app.getHttpServer()).post(
      '/api/auth/refresh',
    );
    return refreshCookie
      ? refreshRequest.set('Cookie', refreshCookie)
      : refreshRequest;
  }

  function signOut(refreshCookie?: string) {
    const signOutRequest = request(app.getHttpServer()).post(
      '/api/auth/sign-out',
    );
    return refreshCookie
      ? signOutRequest.set('Cookie', refreshCookie)
      : signOutRequest;
  }

  describe('POST /api/auth/sign-up', () => {
    it('should create the account, return an access token with the user and set the refresh cookie when the sign-up is valid', async () => {
      const response = await signUp();

      expect(response.status).toBe(201);
      expect(response.body).toEqual(EXPECTED_AUTH_RESPONSE);

      const setCookie = (
        response.headers['set-cookie'] as unknown as string[]
      ).join(';');
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('Secure');
      expect(setCookie).toContain('SameSite=Strict');
      expect(setCookie).toContain('Path=/api/auth');
    });

    it('should answer 409 when the email is already registered', async () => {
      await signUp();

      const response = await signUp();

      expect(response.status).toBe(409);
    });

    it('should answer 400 and create no user when the body is invalid', async () => {
      const body = buildSignUpBody('not-an-email');

      const response = await request(app.getHttpServer())
        .post('/api/auth/sign-up')
        .send(body);

      expect(response.status).toBe(400);
      expect(await prisma.user.count()).toBe(0);
    });
  });

  describe('POST /api/auth/sign-in', () => {
    beforeEach(async () => {
      await signUp();
    });

    it('should sign in when the password is right', async () => {
      const response = await signIn();

      expect(response.status).toBe(200);
      expect(response.body).toEqual(EXPECTED_AUTH_RESPONSE);
      expect(extractRefreshCookie(response)).toMatch(/^refresh_token=.+/);
    });

    it('should sign in when the email differs in case or has surrounding spaces', async () => {
      const response = await signIn('  USER@Example.com ');

      expect(response.status).toBe(200);
    });

    it('should answer the same way when the password is wrong or the email is unknown, so neither reveals which emails exist', async () => {
      const wrongPassword = await signIn(TEST_EMAIL, 'wrong-password');
      const unknownEmail = await signIn('nobody@example.com');

      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
    });

    it('should answer 429 when an account has had too many sign-in attempts', async () => {
      for (
        let attempt = 1;
        attempt <= SIGN_IN_ATTEMPTS_PER_ACCOUNT;
        attempt++
      ) {
        const response = await signIn(TEST_EMAIL, 'wrong-password');
        expect(response.status).toBe(401);
      }

      const blockedAttempt = await signIn();

      expect(blockedAttempt.status).toBe(429);
    });
  });

  describe('GET /api/users/me (protected route)', () => {
    it('should answer 401 when the request has no access token', async () => {
      const response = await request(app.getHttpServer()).get('/api/users/me');

      expect(response.status).toBe(401);
    });

    it('should answer 401 when the access token is malformed', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/users/me')
        .set('Authorization', 'Bearer not-a-real-token');

      expect(response.status).toBe(401);
    });

    it('should return the signed-in user without the password hash when the access token is valid', async () => {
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

    it('should return a new access token and rotate the refresh cookie when the refresh cookie is valid', async () => {
      const response = await refresh(signUpCookie);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(EXPECTED_AUTH_RESPONSE);
      expect(extractRefreshCookie(response)).not.toBe(signUpCookie);
    });

    it('should refuse it, clear the cookie and end the whole sign-in when a refresh token is reused (theft)', async () => {
      const secondCookie = extractRefreshCookie(await refresh(signUpCookie));

      const reuse = await refresh(signUpCookie);

      expect(reuse.status).toBe(401);
      expect(clearsRefreshCookie(reuse)).toBe(true);
      // The newer token belongs to the same family, so it is revoked too.
      expect((await refresh(secondCookie)).status).toBe(401);
    });

    it('should answer 401 when the request has no refresh cookie', async () => {
      const response = await refresh();

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/auth/sign-out', () => {
    let signUpCookie: string;

    beforeEach(async () => {
      signUpCookie = extractRefreshCookie(await signUp());
    });

    it('should revoke the refresh token and clear the cookie when signing out', async () => {
      const response = await signOut(signUpCookie);

      expect(response.status).toBe(204);
      expect(clearsRefreshCookie(response)).toBe(true);
      expect((await refresh(signUpCookie)).status).toBe(401);
    });

    // Uses the user the beforeEach created; the laptop and phone sign in on their own.
    it('should sign out only this device when the same user is signed in elsewhere', async () => {
      const laptopCookie = extractRefreshCookie(await signIn());
      const phoneCookie = extractRefreshCookie(await signIn());

      const signOutResponse = await signOut(laptopCookie);

      expect(signOutResponse.status).toBe(204);
      expect((await refresh(laptopCookie)).status).toBe(401); // laptop: signed out
      expect((await refresh(phoneCookie)).status).toBe(200); // phone: still signed in
    });

    it('should answer 204 when there is no cookie too, so the response reveals nothing', async () => {
      const response = await signOut();

      expect(response.status).toBe(204);
    });
  });

  describe('Redis refresh-token store', () => {
    it('should keep only a hash of the refresh token and record the sign-in in the user set when signing in', async () => {
      const refreshCookie = extractRefreshCookie(await signUp());
      // Everything after the first '=' is the value (a token can contain '=' too); Express URL-encodes it.
      const rawRefreshToken = decodeURIComponent(
        refreshCookie.slice(refreshCookie.indexOf('=') + 1),
      );
      const user = await prisma.user.findUniqueOrThrow({
        where: { email: TEST_EMAIL },
      });

      const userFamilyIds = await redis.zrange(
        `mealplanner:rt:user:${user.id}`,
        0,
        -1,
      );
      expect(userFamilyIds).toHaveLength(1);

      const storedKeys = await redis.keys('mealplanner:rt:*');
      expect(storedKeys.some((key) => key.includes(rawRefreshToken))).toBe(
        false,
      );
    });
  });
});
