import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Vitest config for the web workspace (Packet 004 §35 — official test framework).
// Pure server/engine tests run in Node; React component tests run in jsdom
// (matched by filename). Workspace packages (@fitness/*) resolve to their TS
// `exports` and are transformed by Vite.
export default defineConfig({
  // Use React's automatic JSX runtime so test files need no explicit React import.
  esbuild: { jsx: 'automatic', jsxImportSource: 'react' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    // globals: true enables @testing-library/react auto-cleanup between tests.
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    environmentMatchGlobs: [['src/**/*.test.tsx', 'jsdom']],
    setupFiles: ['./vitest.setup.ts'],
  },
});
