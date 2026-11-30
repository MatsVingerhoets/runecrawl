import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{shared,server,client,keycloak-theme}/src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    env: { NODE_ENV: 'test' },
    // Server integration tests share the dev database; run files one at a time.
    fileParallelism: false,
  },
});
