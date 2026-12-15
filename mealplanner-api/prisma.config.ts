import { config as loadEnvFile } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

// .env.<NODE_ENV>: `npm run migrate` sets development, `npm run migrate:test` sets test.
loadEnvFile({ path: `.env.${process.env.NODE_ENV}` });

export default defineConfig({
  // Multi-file schema: one .prisma file per feature in this folder.
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
    // `npx prisma db seed` runs this: fills the food catalog (safe to rerun).
    seed: 'ts-node prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
