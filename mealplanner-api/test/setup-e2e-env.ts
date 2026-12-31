import { join } from 'node:path';

// Runs before every E2E test file, before its imports: AuthenticationModule reads JWT_SECRET
// from process.env as soon as app.module.ts is imported. ConfigModule never overrides
// variables that are already set, so these win over any other env file.
process.loadEnvFile(join(__dirname, '..', `.env.${process.env.NODE_ENV}`));

process.env.OPENAI_API_KEY = 'testing';

// Always fake, so a test can never change real photos.
process.env.SUPABASE_BUCKET_ENDPOINT = 'https://storage.invalid/storage/v1/s3';
process.env.SUPABASE_BUCKET_REGION = 'testing';
process.env.SUPABASE_BUCKET_ACCESS_KEY_ID = 'testing';
process.env.SUPABASE_BUCKET_SECRET_ACCESS_KEY = 'testing';
process.env.AVATARS_PUBLIC_URL = 'https://storage.invalid/avatars';

// The tests delete every user and flush Redis. Refuse to run against anything but test databases.
const databaseUrl = process.env.DATABASE_URL ?? '';
const redisUrl = process.env.REDIS_URL ?? '';
if (!new URL(databaseUrl).pathname.endsWith('_test')) {
  throw new Error(
    'E2E tests need a DATABASE_URL whose database name ends with "_test".',
  );
}
if (new URL(redisUrl).pathname !== '/1') {
  throw new Error(
    'E2E tests need a REDIS_URL that uses Redis database 1 (redis://host:port/1).',
  );
}
