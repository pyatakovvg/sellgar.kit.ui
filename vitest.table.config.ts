import { defineConfig } from 'vitest/config';

import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      '@sellgar/kit/table': fileURLToPath(new URL('./src/table/index.ts', import.meta.url)),
    },
  },
  test: {
    include: ['src/table/**/__test__/**/*.test.{ts,tsx}', 'tests/table-*.test.ts', 'tests/postcss-*.test.ts', 'src/core/components/layout/scrollbar/__test__/*.test.ts'],
    pool: 'forks',
    maxWorkers: 2,
  },
});
