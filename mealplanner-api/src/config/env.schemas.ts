import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.url(),
  // HS256 needs at least 32 bytes: generate with `openssl rand -base64 32`.
  JWT_SECRET: z.string().min(32),
  // Refresh-token store, e.g. redis://localhost:6379.
  REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  // The web app's exact origin (scheme + host + port, no trailing slash): the only site
  // allowed to call the API from a browser with cookies. Defaults to Vite's dev server.
  WEB_ORIGIN: z.url().default('http://localhost:5173'),
  // OpenAI API key for meal plan generation (platform.openai.com). Never logged.
  OPENAI_API_KEY: z.string().min(1),
});

export type Env = z.infer<typeof envSchema>;
