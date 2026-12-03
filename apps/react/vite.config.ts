import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Hot-reload fiable sous Docker (volume monté).
    watch: { usePolling: true },
    // Le navigateur appelle `/api/...` (même origine, pas de CORS) ; Vite relaie vers l'API.
    // Docker : API_URL=http://python:8000 (docker-compose.yml). Hors Docker : localhost.
    proxy: {
      '/api': { target: process.env.API_URL ?? 'http://localhost:8000', changeOrigin: true },
    },
  },
});
