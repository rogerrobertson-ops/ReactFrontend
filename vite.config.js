import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, /api is proxied to NodeBackend (override with API_URL)
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': process.env.API_URL ?? 'http://localhost:3000',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.js'],
  },
});
