# PWA Sample

Use Node.js 24 and npm from this directory. Run `npm ci` and `npm start` for local development.
Run `npm test` for the component test or `npm run cover` for Cobertura coverage.

## Cloudflare Workers

Use the following Workers Builds settings for the GitHub repository.

| Setting | Value |
| --- | --- |
| Root directory | `src/pwa-sample-app` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Production branch | `master` |

Use the default dependency install step. The npm lockfile selects npm.
Match the Worker name in `wrangler.jsonc` to the dashboard before the first deployment.
Wrangler serves the `build/` directory as static assets with a fallback to the React router.
The browser service worker at `/service-worker.js` provides offline navigation.

The optional build variables `REACT_APP_VERSION`, `REACT_APP_SENTRY_DSN` and `REACT_APP_GA`
are public values embedded in the client bundle. Keep secrets out of these variables.

## Verify before switching the domain

1. Run `npm run build` and `npm run deploy -- --dry-run`.
2. Run `npm run preview` to serve the build through Wrangler. In a fresh browser profile,
   load `/camera` directly and reload. Verify `/manifest.json`, `/.well-known/assetlinks.json`
   and `/service-worker.js` return the corresponding files.
3. Visit `/localstorage`, add a task, wait for the service worker to activate, then reload
   offline. The saved task should still appear. Remote maps still need a connection.
4. Verify the same routes on the deployed preview before moving `pwa.mypoc.dev` from Azure.
   Close old tabs and reopen the site to let the updated service worker take control.
