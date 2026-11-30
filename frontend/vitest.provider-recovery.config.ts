import { defineConfig } from 'vitest/config';
import { frontendTestConfig } from './vitest.config.ts';

// Focused diagnostic suite; the complete global quality gate remains separate.
export default defineConfig({
  ...frontendTestConfig,
  test: {
    ...frontendTestConfig.test,
    include: ['src/test/transport-contracts.spec.ts'],
  },
});
