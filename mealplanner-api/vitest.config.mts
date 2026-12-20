import { defineConfig } from 'vitest/config';

// Unit tests: every *.spec.ts under src/. Nest's dependency injection needs the
// decorator metadata that tsconfig.json turns on (emitDecoratorMetadata).
export default defineConfig({
  test: {
    root: 'src',
    include: ['**/*.spec.ts'],
    environment: 'node',
  },
});
