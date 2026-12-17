import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  envPrefix: 'REACT_APP_',
  resolve: {
    alias: { components: fileURLToPath(new URL('./src/components', import.meta.url)) }
  },
  build: { outDir: 'build' },
  plugins: [
    VitePWA({
      manifest: false, // Keep the existing public/manifest.json and Android app links.
      filename: 'service-worker.js',
      injectRegister: 'script',
      workbox: {
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/\.well-known\//],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}', 'manifest.json']
      }
    })
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts']
  }
});
