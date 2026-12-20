# pwa-sample
[![Build Status](https://dev.azure.com/luttibcoelho/pwa-sample/_apis/build/status/lutticoelho.pwa-sample?branchName=master)](https://dev.azure.com/luttibcoelho/pwa-sample/_build/latest?definitionId=1&branchName=master)

An example of features that can be used on Progressive Web Apps.

## Pull request checks

For pull requests targeting `master`, the [workflow](.github/workflows/pr-tests.yml)
compares unit tests and line coverage on the exact base and
proposed merge. Read the **PR tests and coverage** summary in Actions or the
updated bot comment on eligible PRs. Coverage is informational. A decrease never
fails a check.

[Mutation testing](src/pwa-sample-app/README.md#local-mutation-testing) runs
locally on demand with `npm run test:mutation` in `src/pwa-sample-app`.

[Optional Cloudflare previews](.github/ci/previews.md) add a stable PR link
and a verified version link to the same comment. They are off by default.

[Playwright smoke tests](src/pwa-sample-app/README.md#browser-smoke-tests)
run on Chromium against the verified Worker version or a local Wrangler build.
The report identifies the PR head, target and test results.

See the [report guide](.github/ci/README.md) and [roadmap](ROADMAP.md) for details and upcoming work.
