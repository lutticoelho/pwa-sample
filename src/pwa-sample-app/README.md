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

## Catalog and examples

The catalog in `src/features.ts` maps each stable route to a React component, an example
module, a usage example, and documentation. The demo imports its browser API helper
from `src/examples`. The viewer reads that same helper through Vite's raw import,
removes the module export and adds the standalone call. Keep each helper free of
imports so the copied JavaScript works in a click handler. Never evaluate copied code
inside the app. The in-app examples and fonts are cached with the app shell.
External links, maps and some browser services still need connectivity.

Device mode follows the OS. Choosing Light or Dark stores `pwa-samples.theme` locally.
Returning to Device mode removes the override. When site storage is blocked, the
selection applies to the current visit. Both themes work without a network connection.

For manual checks, switch themes, reload, and switch the system theme while Device
mode is selected. On a phone, open each example without granting permission, switch
to View code, and copy the JavaScript. Verify that the browser only requests a device
after explicit activation. Leave a running demo and check that capture ends.

## Checking compatibility

Each example ID in `src/features.ts` selects both the JavaScript helper and a passive
check in `src/compatibility.ts`. The catalog flags missing APIs and insecure contexts.
Every example stays accessible so visitors can still read and copy the source.

The demo page reports API presence separately from permission. Camera, microphone and
location listen for permission changes when the browser accepts the corresponding
query. A missing or rejected query leaves permission unknown. Only starting the demo
can confirm working hardware or a successful operation. Keep checks free of prompts,
device access and writes to browser storage.

For a mobile smoke test, open each route at 320px and switch between Try it and View
code. Check the same routes offline once caching has finished. Revoke a site permission
in browser settings, return to the demo, grant access again and verify recovery.
On unsupported devices check that the example and any setup instructions remain readable.
