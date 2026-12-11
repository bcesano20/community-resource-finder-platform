import { readFileSync } from 'node:fs';
import path from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Single source of truth for the app version: package.json
const packageJson = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, './package.json'), 'utf-8'),
) as { version: string };

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Replaced at build time: every __APP_VERSION__ in the code becomes the literal version string
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  resolve: {
    alias: {
      '@/components': path.resolve(import.meta.dirname, './src/components'),
      '@/pages': path.resolve(import.meta.dirname, './src/pages'),
      '@/hooks': path.resolve(import.meta.dirname, './src/hooks'),
      '@/api': path.resolve(import.meta.dirname, './src/apiCalls'),
      '@/apiParsers': path.resolve(import.meta.dirname, './src/apiParsers'),
      '@/types': path.resolve(import.meta.dirname, './src/types'),
      '@/helpers': path.resolve(import.meta.dirname, './src/helpers'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.ts',
  },
});
