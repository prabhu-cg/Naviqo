/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ isSsrBuild }) => ({
  // Site root. Set BASE_PATH=/Naviqo/ when hosting under a sub-path such as GitHub Pages.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  // The marketing site is at the root, the application at /app/.
  build: isSsrBuild ? {} : { rollupOptions: { input: { site: 'index.html', app: 'app/index.html' } } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    // Code export reads stylesheets as text (?raw); the test runner would otherwise replace them with nothing.
    css: { include: [/\.css\?raw$/] },
    include: ['src/**/*.test.{ts,tsx}'],
  },
}));
