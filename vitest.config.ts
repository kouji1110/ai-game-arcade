import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      include: ['src/lib/**', 'scripts/lib/**', 'server/app.ts', 'server/api.ts', 'server/db.ts', 'server/guard.ts'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
