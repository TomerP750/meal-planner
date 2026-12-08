import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  // Multi-file schema: one .prisma file per feature in this folder.
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
