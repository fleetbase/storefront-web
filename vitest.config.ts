import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    testTimeout: 15_000,
    include: ['tests/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**'],
    coverage: {
      provider: 'v8',
      include: [
        'app/**/*.{ts,tsx}',
        'components/**/*.{ts,tsx}',
        'features/**/*.{ts,tsx}',
        'lib/**/*.{ts,tsx}',
        'plugins/**/*.{ts,tsx}',
        'middleware.ts',
        'next.config.mjs',
        'storefront.config.ts'
      ],
      exclude: ['**/*.d.ts', 'lib/types.ts', 'plugins/types.ts'],
      reporter: ['text', 'text-summary', 'html', 'json', 'json-summary', 'lcov'],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 }
    }
  },
  resolve: {
    alias: {
      '@': new URL('.', import.meta.url).pathname
    }
  }
});
