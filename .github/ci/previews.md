# Cloudflare PR previews

Previews are off by default. The ordinary tests, coverage comparison and PR
comment work without Cloudflare credentials. The production Worker remains
`pwa-sample`. This feature has no production deploy step.

## Enable after merging the workflows into master

1. In Cloudflare, create a separate Worker named **pwa-sample-preview**. Start
   with an empty or placeholder Worker. Enable its workers.dev route and
   **Version URLs** under **Settings → Domains & Routes**. Keep this Worker
   free of production routes, secrets, analytics, bindings and Git deployments.
   The PR workflow uploads versions and leaves the default deployment alone.
2. Create an [account-owned API token](https://developers.cloudflare.com/workers/authorization/)
   with Workers Editor access scoped to that existing Worker. Record the account ID.
3. In GitHub **Settings → Environments**, create `cloudflare-preview`.
   Under **Deployment branches and tags**, select **Selected branches and tags**
   and add only the **branch** `master`. The publisher runs on the default
   branch. Put the token in this environment as a secret, away from PR jobs.
4. Configure the settings below. Turn the repository switch on last.

| Location | Name | Value |
| --- | --- | --- |
| Environment secret | `CLOUDFLARE_API_TOKEN` | Token for the preview Worker |
| Environment variable | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| Repository variable under Settings → Secrets and variables → Actions | `CLOUDFLARE_PR_PREVIEWS` | `true` |

Open a same-repository PR against `master`, reopen one or push another commit.
The first PR introducing these workflows cannot test the trusted publisher
before it reaches the default branch. Fork and Dependabot PRs skip publication.
Set the switch to `false` or remove it to stop new previews.

## What reviewers see

The existing bot comment gets two links after verification. The **PR link**
follows the latest upload for that PR. The **verified build** link identifies
a single Worker version, so use that link when reproducing a problem or
testing with a fresh service worker. The preview builds the PR head. The
unit test comparison continues to measure the base and proposed merge.

The [PR workflow](../workflows/pr-tests.yml) builds static assets with read-only
access, blank GA and Sentry settings and no deployment token. Its artifact
lasts three days and excludes hidden files such as production Android app links.
The [publisher](../workflows/pr-preview.yml) starts on completion, matches
the triggering run to an open PR and rechecks the current head before upload.
A successfully built preview can help diagnose failing tests. Test results
remain visible independently of publication.

Only the default branch supplies the publishing code, npm lock, Wrangler
[configuration](../../src/pwa-sample-app/wrangler.preview.jsonc) and headers.
The publisher treats the downloaded files as static data. It runs
`wrangler versions upload --preview-alias pr-<number>` with the preview
configuration and exposes the API token only to that step. Both URLs must
serve the expected commit prefix, version and build time at `/version.json`.
The app reports the first eight characters of the commit. Verification retries
during propagation and rejects redirects. A failure links to the publisher log.
If comments are unavailable, check the **Cloudflare PR preview** run summary.

## Browser checks

After publication, a separate read-only job runs Playwright against the
verified version. It receives no Cloudflare credentials. If publication
fails, it validates the original PR artifact and serves it locally through
Wrangler. The comment reports publication and browser outcomes separately.
See the [report guide](README.md#chromium-smoke-tests) for the fallback paths.

The preview workflow uses tests and dependencies from the default branch.
Changes to this suite take effect for published previews after merging.
With previews disabled, the regular PR workflow runs the PR's own tests.

## Closing and retention

Closing or merging a PR cancels pending publication for the branch and marks
the comment inactive. The close handler only reads trusted code and updates
the comment. It does not delete versions. URLs are public by default.
Treat the preview as untrusted web content and use test data only.
The noindex headers discourage indexing and provide no access control.

[Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)
follow [Cloudflare version retention](https://developers.cloudflare.com/workers/versions-and-deployments/versions/#version-retention).
Versions normally expire after 30 days, with exceptions for deployed versions
and the latest 100 versions. Aliases can move to newer versions. To stop
access across this Worker, disable its Version URLs and the repository switch.

## First live check

- Open an eligible PR. Check the two links and compare `/version.json` with the PR head.
- Check the browser summary for the verified version URL and open the
  `playwright-chromium` artifact in the same run.
- Push another commit. Check that the PR link stays stable, the version link
  changes and the bot edits its existing comment.
- Close the PR. Check that the links are replaced by the inactive message.
- For a local check, run `node --test .github/ci/*.test.mjs` from the repository
  root. In `src/pwa-sample-app`, run `npm ci`, `npm run build` and
  `npx --no-install wrangler versions upload --config wrangler.preview.jsonc --preview-alias pr-1 --dry-run`.
  The dry run does not contact the live Worker to verify URLs.
