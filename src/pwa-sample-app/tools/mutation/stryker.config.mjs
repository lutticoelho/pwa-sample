import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

export default {
  testRunner: 'vitest',
  plugins: [require.resolve('@stryker-mutator/vitest-runner'), require.resolve('./plugins.mjs')],
  ignorers: ['vite-glob'],
  mutate: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.{test,spec}.*',
    '!src/**/__tests__/**',
    '!src/**/*.d.ts',
    '!src/setupTests.ts',
    '!src/**/generated/**',
    '!src/**/*.generated.*',
  ],
  ignorePatterns: ['tools/mutation', '.mutation-tools', 'reports', 'coverage', 'build'],
  coverageAnalysis: 'perTest',
  concurrency: 2,
  timeoutMS: 5000,
  timeoutFactor: 1.5,
  reporters: ['progress-append-only', 'json', 'html', 'metrics'],
  thresholds: { break: null },
};
