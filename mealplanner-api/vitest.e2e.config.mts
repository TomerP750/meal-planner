import { defineConfig } from 'vitest/config';

// End-to-end tests: every *.e2e-spec.ts under test/. They need the test Postgres and Redis running.
export default defineConfig({
  test: {
    root: 'test',
    include: ['**/*.e2e-spec.ts'],
    environment: 'node',
    // Loads .env.test and refuses to run against anything but the test databases.
    setupFiles: ['./setup-e2e-env.ts'],
    // Every file empties the same database, so two files must never run at once.
    fileParallelism: false,
    // Each test starts the whole app.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
