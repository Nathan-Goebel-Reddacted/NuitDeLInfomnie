import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Hot-reload fiable sous Docker (volume monté).
    watch: { usePolling: true },
    // API_URL : http://python:8000 sous Docker, localhost sinon
    proxy: {
      '/api': { target: process.env.API_URL ?? 'http://localhost:8000', changeOrigin: true },
    },
  },
});
