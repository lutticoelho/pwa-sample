# PWA Sample

Use Node.js 24 and npm from this directory. Run `npm ci` and `npm start` for local development.
Run `npm test` for the component test or `npm run cover` for Cobertura coverage.

## Browser smoke tests

Run these commands from this directory with Node.js 24.

```sh
npm ci
npx playwright install --only-shell chromium
npm run build
npm run test:e2e
npx playwright show-report
```

Playwright starts and stops Wrangler on `127.0.0.1:8787`. Leave that port
free and rebuild after changing the app. The tests exercise catalog navigation,
deep links, offline reload with saved data and theme, file download and import,
protocol text and the code viewer at 360 pixels wide.

To test a published build, set `SMOKE_PREVIEW_URL` to the **Verified build**
URL from the PR comment, without a trailing slash. This skips the local
server and build requirement. Set `SMOKE_SHA` to the PR head SHA to check
the commit prefix in `/version.json` as CI does. The moving PR alias is rejected.

On Linux, use `npx playwright install --with-deps --only-shell chromium` if
system libraries are missing. To use an existing Chromium executable, set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its full path.

The HTML report includes screenshots and traces for failed browser tests.
Check actual installation, OS file associations and protocol prompts
manually using the [installed app demos](#installed-app-demos).

## Local mutation testing

After `npm ci`, run the following in this directory to test the current checkout.

```sh
npm run test:mutation
```

The command installs the locked [Stryker tools](tools/mutation/package.json)
in their own directory and uses the app's Vitest installation. Only this
command runs Stryker. Unit tests, PR checks, builds and deployments skip it.

A full run can take hours. To try one file first, use
`npm run test:mutation -- --mutate src/examples/camera.js`. For an initial
test pass without executing mutants, use `npm run test:mutation -- --dryRunOnly`.

Open `reports/mutation/mutation.html` after a completed run. The same directory
contains `mutation.json` and `metrics.json`. Runs reuse these paths, so save
a copy before comparing two runs. A single-file score covers only that file.
The score includes uncovered mutants and has no minimum threshold.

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

The optional build variables `REACT_APP_SENTRY_DSN` and `REACT_APP_GA`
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

## Notifications and media

After the service worker finishes caching the production build, try these routes offline.
The samples use the site's existing worker and require no external media or push service.

| Route | Try it |
| --- | --- |
| `/notifications` | Edit the preview, grant permission, then select **Show notification**. Check the notification center and tap the message to focus or reopen the demo. Test a denied permission separately. |
| `/media-session` | Play the 32-second instrumental **Orbit**. Pause, resume or seek from your device’s media controls. Leaving the demo releases the controls. |
| `/picture-in-picture` | Play the silent 12-second video, open the floating window, switch apps and return. Try closing the window using both the OS and the page controls. |

Notifications require HTTPS or localhost and an active service worker. Use a preview
build rather than the Vite development server. The local notification uses a fixed
tag. `public/notification-click.js` handles that tag only and opens a fixed local route.
Use an innocuous message because the system may display it on a locked screen.

The original audio, video and artwork are included with this project. Vite inlines
the short MP3, MP4 and WebM samples into the lazy demo modules so offline playback
and seeking do not depend on HTTP range requests. Unsupported system controls leave
the inline players available. Neither player starts automatically.

## Installed app demos

Install a production build over HTTPS to test the system menus and icon. The previews
also work in an ordinary tab and offline after the service worker finishes caching.
Use **View code** to copy JavaScript and, where relevant, a field to merge into an
existing manifest. Vite reads the same fields from `public/manifest.json` at build time.

| Route | Test |
| --- | --- |
| `/shortcuts` | Press and hold or right-click the installed app icon. Compare the available items with the three preview links. The OS may display fewer. Opening the scanner or camera shortcut leaves capture off until requested. |
| `/share-target` | Share a public link or text from another app to PWA Samples. Check the displayed title, text and URL, then clear them. **Try sample data** simulates a payload without testing OS registration. |
| `/file-handling` | Select **Download sample**, then use the desktop’s **Open with** menu on `hello.pwasample`. Select PWA Samples and look for **Received through the launch queue**. **Choose file** works without installing. |
| `/protocol-handling` | Edit the public test message. Use **Preview** in a tab or **Open in app** to request a system launch. A successful handoff shows **Received link** in the installed app. |
| `/app-badge` | Preview 1–99 and choose **Set badge**. Inspect the icon and choose **Clear badge**. An accepted request does not prove a visible change. The OS may show a dot, a number or nothing. |

The share target uses GET for text only. Use public data because the initial URL may
appear in request logs. The app removes the query before initializing analytics and
error reporting. It displays the fields as text, never follows shared URLs and
does not store a history. To check the receiver directly, open
`/share-target?title=Demo&text=Hello&url=https%3A%2F%2Fexample.com` and then reload.
The second visit should show no previous content. Outbound sharing remains at `/share`.

File handling reads only the first file of each launch, with a 1 MiB limit. The
custom extension avoids claiming common file types. The picker uses the same UTF-8
reader and does not test the OS association. No file contents are uploaded or saved.

The protocol handler accepts `web+pwasamples://demo/open?message=Hello` with one
message up to 120 characters. To test the receiver directly, visit
`/protocol-handling?url=web%2Bpwasamples%3A%2F%2Fdemo%2Fopen%3Fmessage%3DHello`.
Check that only the path remains and a reload clears the message. The original
request may appear in logs. Use public data. Links and files render as plain text.

The browser cannot reliably inspect the OS shortcut and share menus, file
associations or protocol registration. These four entries are marked **Check on device** and excluded from the automatic API count. Badge
detection checks both JavaScript methods without calling them. Test the actual menus
after the installed app has picked up the new manifest. App updates and OS menu
refreshes may happen at different times.

## QR and barcode scanner

Open `/scanner` and select a sample or a JPEG, PNG or WebP file up to 16 MiB.
**Start camera** asks for video only and prefers the rear camera. The first match
stops capture. Leaving the demo or hiding the tab also releases the camera.
Results stay in memory. Links appear as text and copying requires a click.

The standalone example uses the browser's BarcodeDetector. The demo also loads
the ZXing reader if native detection is unavailable, fails or finds nothing.
Workbox caches the reader and its WASM file from this origin. To check offline
support, load the home page, wait for service worker activation, go offline
and open `/scanner` directly. Try all ten sample images under **Try a sample**
and **More formats**. Check the reader name and copy the decoded value.

Expected formats are QR Code, EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39,
ITF, Data Matrix and PDF417. An EAN-13 starting with zero is shown as its
equivalent UPC-A. Verify the UPC samples copy as `036000291452` and `04252614`.
See `public/scanner-licenses.txt` for third-party notices.

## Sharing, clipboard and screen demos

| Route | Try it |
| --- | --- |
| `/share` | Edit a message and open the system share menu. Cancel or choose an app. The shared URL is the site root without query parameters or fragments. |
| `/clipboard` | Copy a short message. Select **Paste text** to read the clipboard, or use the device’s paste command if reading is unavailable or blocked. |
| `/fullscreen` | Expand the illustration, then exit with the button or Escape. |
| `/wake-lock` | Keep the screen awake. Switch tabs or leave the demo and verify the lock is released. Returning requires another click. |

Open `/compatibility` to check API availability without activating any demo.
The clipboard check tests for write support. Read access can be restricted independently.
The demo pages and source code work offline once cached. Sharing destinations can require a network connection.

## Files, storage and connectivity

- On `/file-access`, choose a UTF-8 text file up to 1 MiB. Edit the text and
  download a separate copy. The picker uses `showOpenFilePicker` when available
  and a file input elsewhere. The demo keeps the draft in memory and never
  uploads the file or writes to the original.
- On `/indexeddb`, save two key/value pairs, then update one by reusing its key.
  Each record includes a timestamp. Reopen this page offline in the same browser
  profile and select **Read records**. Delete a record and check that the other
  record and the local storage demo are unchanged. The database
  `pwa-samples.indexeddb` opens only on an explicit action.
- On `/network-status`, select **Test connection** while online and again after
  turning off Wi-Fi and mobile data. The browser status follows online/offline
  events. A separate request checks for the text `ok` at `/network-check.txt`
  with a five-second timeout. Keep that file out of the precache and SPA fallback,
  and preserve its `no-store` header. A cached app can continue working while the
  check fails. The result applies only to this site.

## Device sensors

Open `/device-orientation` or `/device-motion` on a phone over HTTPS. Each
example starts only when you select **Start**. If the browser requires permission,
the call is made directly from the click. A positive compatibility check means
the event API exists. The demo stops with a retry message after five seconds
without an initial reading.

* Start with the screen facing up. Lift one edge at a time to compare the angles
  on the orientation dials. Alpha measures rotation around Z, beta around X and
  gamma around Y. The dials show angles in degrees, not compass headings.
* Move the phone gently, then rotate it in place. Acceleration is in m/s².
  The demo labels readings that include gravity when linear acceleration is
  unavailable. Rotation rates are in degrees per second. Missing values appear
  as a dash. The bars span ±20 m/s² and ±180°/s. The numbers can exceed the scale.
* Select **Stop** to freeze the last display. Hiding the tab, switching away
  from the demo on a phone or leaving the route also stops the listeners.
  Only the current reading is held in memory. Try both pages again offline.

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

## App updates

The production build writes the same release information into the bundle and
`/version.json` (version, short commit when available and UTC build time).
The version in `package.json` also feeds the initial HTML title and the Sentry release.
To prepare a release, run `npm version minor --no-git-tag-version` here (or use
`patch` or `major` as appropriate). Commit both package files. Remove any old
`REACT_APP_VERSION` setting from CI when convenient. It no longer controls the app.
Rebuilding the same version still produces a new build identity. The JSON endpoint is never precached and uses `no-store`.
The browser only offers an update after a replacement worker finishes installing.

React owns the single root registration. Keep `/service-worker.js` and its scope
stable. Workbox handles precaching and listens for `SKIP_WAITING`. Checks run at
startup, on reconnect, on return to the foreground and hourly while visible.
Foreground checks have a one-minute minimum interval. The button on `/updates`
bypasses the interval. During development, use a production preview for live checks.

**Update now** activates the waiting worker and reloads the current tab. Save unfinished
work first. Other tabs offer their own reload. **Later** hides the notice for that
session, and the action remains available on `/updates`. Closing all tabs may activate
a waiting release normally. Older versions without this UI may need a one-time close
and reopen of all tabs and installed windows when migrating. No site data needs clearing.

### Verify a release

1. Build and run the Wrangler preview. Visit `/updates`, wait for offline access, save
   a list item on `/localstorage` and choose a theme. Keep both tabs open.
2. Rebuild with a new package version or code change. Serve the second build on
   the same origin. Select **Check for updates**. Confirm **Later** leaves the current
   version running and **Update now** switches builds. Check the other tab independently.
3. Go offline, reopen the saved list in the same profile and confirm the item and theme.
4. The offline simulation writes only `pwa-samples.update-demo`. The live lab at
   `/update-lab/` needs a connection. It switches between two real worker script URLs
   within that scope, serves a different label from each worker, and persists a separate
   `pwa-samples.live-lab` message. The lab is excluded from root precaching and SPA
   navigation fallback. Both exercises have a button to erase only their test message.

### Device compatibility

Open `/compatibility` from the home page to check all samples in the catalog, including
those unavailable in this browser. The count measures API detection in the current
context. A blocked permission does not remove a detected API from that count.
Permission checks are passive. The report uses the Permissions API for camera,
microphone and geolocation. Notifications use `Notification.permission` directly.
Browsers that cannot answer a permission query show **Permission unknown**.

The report checks again when the page becomes visible or the visitor selects
**Check again**. The results stay in memory and the page works with the cached app
shell. Each row opens the existing sample. On mobile, **Compatibility** is next to
**Try it** and **View code**. On desktop, use **Show compatibility** above the two
panels. Add hardware requirements and usage notes to the corresponding entry in
`src/compatibility.ts` when adding a sample.
