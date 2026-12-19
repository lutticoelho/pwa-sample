# PWA Samples roadmap

Keep each example independent. Visitors should be able to try it, read its code and see which steps need an installed app or a compatible device.

## P3.2 · Open files and links (2.7.0)

- **File handling** — use the desktop’s Open with menu for a small `.pwasample` text file. Also provide a download and a local picker.
- **Protocol handling** — open `web+pwasamples` links and display their message as text. Provide an in-page preview and a manual system test.
- Preserve existing routes, offline access and stored data. See the [test guide](src/pwa-sample-app/README.md#installed-app-demos).

## P4 · SDLC improvements (planned)

Give reviewers reproducible results and a preview for each pull request targeting `master`. Keep production deployment on the existing `master` path. Deliver the following changes as separate PRs.

### P4.1 · Unit tests and coverage

1. Use GitHub Actions on PR open, reopen and synchronization. Cancel obsolete runs for that PR. Check out the exact base SHA from `master` and the proposed merge SHA in separate clean directories. Record the head SHA as well.
2. Use Node 24, `npm ci` and Vitest in `src/pwa-sample-app`. Measure line coverage with V8 over the same production source patterns, including untested files. Exclude tests, generated code, declarations and build output. Keep Cobertura and add a machine-readable summary.
3. Publish the unit test result, covered and total lines, percentages and signed difference in the Actions job summary. Include the UTC run time, both measured SHAs, the PR head and a link to the diff. Keep reports as artifacts. Reuse a baseline only when the base SHA, tooling and measurement settings match.

### P4.2 · Mutation testing and PR report

Run StrykerJS with its Vitest runner on the same two revisions. Verify runner compatibility with the project's Vitest version before pinning the toolchain. Use identical production scopes, operators, timeout policy and exclusions. Keep JSON and HTML reports with counts for killed, surviving, uncovered and timed-out mutants. Use the runner’s mutation score, including uncovered mutants.

Update a single PR summary after the jobs finish. Link to the reports and include the test outcome, comparison timestamp and commits, plus the preview and browser test status when available. Example layout (illustrative numbers only)

| Metric | master | Proposed merge | Change |
| --- | ---: | ---: | ---: |
| Line coverage | 72.40% | 72.10% | −0.30 pp |
| Mutation score | 51.00% | 52.25% | +1.25 pp |

Compute changes from unrounded percentages in percentage points. If either result is missing, incomplete or incomparable, show **N/A** and explain why. Never substitute zero. Publish available results even when a job fails. If commenting is unavailable, keep the full summary in Actions.

**Both metrics are informational.** No minimums, regression gates, score targets or automatic approval decisions. Do not change tests, exclusions or mutation operators just to improve a number. Report real test failures and infrastructure errors separately. Humans evaluate the results.

### P4.3 · Optional Cloudflare Worker preview

- Provide a repository switch to enable previews automatically on eligible PRs. With it off, tests and reporting still run. With it on, create a preview on open, refresh it on new commits and report its URL and SHA.
- Upload the built static assets to a dedicated preview Worker with Version URLs enabled. Use `wrangler versions upload --preview-alias pr-<number>`. Record the version-specific URL for tests and the stable alias for reviewers. Verify `/version.json` matches the built revision before testing.
- Build PR code in a read-only job without deployment credentials. The publisher uses trusted configuration and pinned tooling, with a scoped token. Never run scripts or Wrangler config from the PR with secrets. Skip automatic publication for untrusted forks. Disable production analytics and keep preview bindings separate from production.
- Cancel pending uploads on close. Mark the preview inactive in the report and document URL retention. Closing a PR alone does not revoke an uploaded version URL.
- See [Cloudflare Worker Version URLs](https://developers.cloudflare.com/workers/configuration/previews/).

### P4.4 · Playwright smoke tests

Run Chromium against the exact preview version when available, otherwise against the production build served locally through Wrangler. Identify the tested target in the report. If preview creation fails, surface the failure even when the local suite passes.

- Open the catalog, follow a demo link, reload the deep link and open **View code**.
- Change theme, save a local item, wait for service worker activation and reload offline. Confirm both the item and theme survive.
- Download the sample file, open it in the picker and verify a protocol message with special characters. Confirm the query is removed and the text stays inert.
- Run a narrow mobile viewport check. Capture the HTML report, failure screenshots and traces. Keep actual OS file associations and system prompts on the manual checklist.

## P5 · Advanced hardware

Explore Web NFC, Bluetooth, USB, Serial, gamepads, screen capture, contact selection and WebXR. Include a compatibility explanation and a safe fallback for each experiment.

## P6 · Features with supporting services

Evaluate Web Push, passkeys, background sync, WebRTC and payment requests. Scope each example’s service dependencies and cost before implementation.
