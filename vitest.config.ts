import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{shared,server,client}/src/**/*.test.{ts,tsx}'],
    env: { NODE_ENV: 'test' },
    // Server integration tests share the dev database; run files one at a time.
    fileParallelism: false,
  },
});
