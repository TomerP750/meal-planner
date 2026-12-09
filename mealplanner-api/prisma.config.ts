import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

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
