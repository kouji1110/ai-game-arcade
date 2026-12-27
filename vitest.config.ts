import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Some tests play a game through thousands of times. On the machine of GitHub Actions, busy with the others, one
    // took 7 seconds: with the usual 5 the site was not published four times on 2026-12-27, though nothing was wrong.
    testTimeout: 30_000,
    coverage: {
      include: ['src/lib/**', 'scripts/lib/**', 'server/app.ts', 'server/api.ts', 'server/db.ts', 'server/guard.ts'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
