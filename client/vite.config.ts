import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const apiServer = 'http://localhost:5000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    strictPort: true,
    // The browser talks to one address only; Vite passes API calls on to the server.
    proxy: {
      '/api': apiServer,
      '/uploads': apiServer,
      '/socket.io': { target: apiServer, ws: true },
    },
  },
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.ts', css: false, testTimeout: 20_000 },
});
