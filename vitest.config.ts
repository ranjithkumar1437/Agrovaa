import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@mandimitra/shared': path.resolve(__dirname, 'shared/src/index.ts'),
      '@mandimitra/server': path.resolve(__dirname, 'server/src/index.ts'),
    },
  },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'node',
    testTimeout: 15000,
  },
});
