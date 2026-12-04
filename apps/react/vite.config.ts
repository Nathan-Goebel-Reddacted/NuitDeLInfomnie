import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'EpiVigile — assistant de survie',
        short_name: 'EpiVigile',
        description: 'Risques et gestes de survie, utilisables hors connexion.',
        lang: 'fr',
        theme_color: '#383ef8',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: /\/(dangers\.json|countries\.geojson)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'nuit-data',
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /\/api\/(protocols|emergency)/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'nuit-api',
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  envDir: '..',
  server: {
    host: '0.0.0.0',
    port: 5173,
    watch: { usePolling: true },
    proxy: {
      '/api': { target: process.env.API_URL ?? 'http://localhost:8000', changeOrigin: true },
      '/ai': { target: process.env.API_URL ?? 'http://localhost:8000', changeOrigin: true },
    },
  },
});
