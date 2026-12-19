import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import manifest from './public/manifest.json' with { type: 'json' };
import pkg from './package.json' with { type: 'json' };
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

function commit() {
  const sha = process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA;
  if (sha && /^[a-f0-9]{7,64}$/i.test(sha)) return sha.slice(0, 8);
  try {
    return execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

export default defineConfig(() => {
  // Use one identity for the running bundle and the uncached release endpoint.
  const release = JSON.stringify({
    version: pkg.version,
    commit: commit(),
    buildDate: new Date().toISOString(),
  });
  return {
    envPrefix: 'REACT_APP_',
    define: {
      __RELEASE__: release,
      __APP_MANIFEST__: JSON.stringify({
        shortcuts: manifest.shortcuts,
        share_target: manifest.share_target,
        file_handlers: manifest.file_handlers,
        protocol_handlers: manifest.protocol_handlers,
      }),
    },
    resolve: {
      alias: { components: fileURLToPath(new URL('./src/components', import.meta.url)) },
    },
    build: { outDir: 'build' },
    plugins: [
      {
        name: 'release-metadata',
        transformIndexHtml(html) {
          return html.replace('__APP_VERSION__', pkg.version);
        },
        generateBundle() {
          this.emitFile({ type: 'asset', fileName: 'version.json', source: release });
        },
      },
      VitePWA({
        manifest: false,
        filename: 'service-worker.js',
        // One registration owner in React, including updates discovered in other tabs.
        injectRegister: null,
        registerType: 'prompt',
        workbox: {
          importScripts: ['/notification-click.js'],
          skipWaiting: false,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/\.well-known\//,
            /^\/update-lab\//,
            /^\/version\.json$/,
            /^\/network-check\.txt$/,
          ],
          globIgnores: ['network-check.txt', 'version.json', 'update-lab/**'],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,wasm}', 'manifest.json'],
        },
      }),
    ],
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/setupTests.ts'],
    },
  };
});
