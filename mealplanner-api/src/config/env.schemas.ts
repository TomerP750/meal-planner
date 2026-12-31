import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.url(),
  
  JWT_SECRET: z.string().min(32),

  REDIS_URL: z.url({ protocol: /^rediss?$/ }),

  WEB_ORIGIN: z.url().default('http://localhost:5173'),

  OPENAI_API_KEY: z.string().min(1),

  SUPABASE_BUCKET_ENDPOINT: z.url(),
  SUPABASE_BUCKET_REGION: z.string().min(1),
  SUPABASE_BUCKET_ACCESS_KEY_ID: z.string().min(1),
  SUPABASE_BUCKET_SECRET_ACCESS_KEY: z.string().min(1),

  AVATARS_PUBLIC_URL: z.url(),
});

export type Env = z.infer<typeof envSchema>;
