/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // CodeMirror changes far less often than app code, so it caches as its own file.
        codeSplitting: { groups: [{ name: 'codemirror', test: /node_modules[\\/](@codemirror|@lezer|@replit)/ }] },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        // Without this, a reply that breaks off halfway leaves the browser waiting forever.
        configure: (proxy) => {
          proxy.on('proxyRes', (backendResponse, _request, browserResponse) => {
            backendResponse.on('close', () => {
              if (!backendResponse.complete) browserResponse.destroy();
            });
          });
        },
      },
    },
  },
});
