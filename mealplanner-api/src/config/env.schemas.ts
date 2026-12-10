import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.url(),
  // HS256 needs at least 32 bytes: generate with `openssl rand -base64 32`.
  JWT_SECRET: z.string().min(32),
});

export type Env = z.infer<typeof envSchema>;
