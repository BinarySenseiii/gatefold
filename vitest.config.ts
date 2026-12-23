import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      'server-only': path.resolve(import.meta.dirname, 'src/testing/empty.ts'),
    },
  },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
