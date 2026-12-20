# PWA Samples roadmap

Keep each example independent. Visitors should be able to try it, read its code and see which steps need an installed app or a compatible device.

## P3.2 · Open files and links (2.7.0)

- **File handling** — use the desktop’s Open with menu for a small `.pwasample` text file. Also provide a download and a local picker.
- **Protocol handling** — open `web+pwasamples` links and display their message as text. Provide an in-page preview and a manual system test.
- Preserve existing routes, offline access and stored data. See the [test guide](src/pwa-sample-app/README.md#installed-app-demos).

## P4 · SDLC improvements (implemented)

Give reviewers reproducible results and a preview for each pull request targeting `master`. Keep production deployment on the existing `master` path. Deliver the following changes as separate PRs.

### P4.1 · Unit tests and coverage (implemented)

The [PR workflow](.github/workflows/pr-tests.yml) tests the exact base and proposed merge on separate Node 24 runners. It publishes the results in the Actions summary and saves both reports. Each run measures the baseline again. See the [report guide](.github/ci/README.md) for coverage scope, artifacts and failure handling.

### P4.2 · Local mutation testing and PR report (implemented)

The [Actions summary and PR comment](.github/ci/README.md) compare unit tests and
line coverage on both revisions. Coverage is informational. Developers can run
[Stryker locally](src/pwa-sample-app/README.md#local-mutation-testing) on the
current checkout. CI and deployment do not run or wait for mutation tests.

### P4.3 · Optional Cloudflare Worker preview (implemented)

[Enable previews](.github/ci/previews.md) to build eligible PR heads without
deployment credentials. A separate workflow on the default branch publishes
static assets to a dedicated Worker, checks both URLs against `/version.json`
and updates the existing PR comment. Closing the PR marks the preview inactive.
Production deployment and local-only mutation testing are unchanged.

### P4.4 · Playwright smoke tests (implemented)

The [Chromium suite](src/pwa-sample-app/README.md#browser-smoke-tests) runs against the verified preview version when available, otherwise against the production build served locally through Wrangler. The report identifies the target and preserves preview failures even when the local suite passes.

- Open the catalog, follow a demo link, reload the deep link and open **View code**.
- Change theme, save a local item, wait for service worker activation and reload offline. Confirm both the item and theme survive.
- Download the sample file, open it in the picker and verify a protocol message with special characters. Confirm the query is removed and the text stays inert.
- Run a narrow mobile viewport check. Capture the HTML report, failure screenshots and traces. Keep actual OS file associations and system prompts on the manual checklist.

## P5 · Advanced hardware

Explore Web NFC, Bluetooth, USB, Serial, gamepads, screen capture, contact selection and WebXR. Include a compatibility explanation and a safe fallback for each experiment.

## P6 · Features with supporting services

Evaluate Web Push, passkeys, background sync, WebRTC and payment requests. Scope each example’s service dependencies and cost before implementation.
