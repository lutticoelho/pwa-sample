# Reviewing PR checks

[PR tests and coverage](../workflows/pr-tests.yml) runs when a PR targeting
`master` opens, reopens or receives new commits. A new run cancels older work on
the same PR. Each run measures the event's exact base SHA and GitHub's proposed
merge SHA, so a later push to `master` cannot change the baseline mid-run.

The Actions summary links the PR diff, head, both measured commits and the run
artifacts. It includes the UTC comparison time and the test outcomes. For
same-repository PRs, a separate job updates one marked GitHub Actions bot comment.
It skips stale heads, closed PRs, forks and Dependabot. If GitHub denies the write,
use the same report in Actions. Only the comment job in this workflow requests
PR write access.
It has no checkout and sends the report as data. The test and comparison jobs
use read-only access. No deployment credentials are needed for tests.

[Optional Worker previews](previews.md) add links to the same comment. A
separate trusted publisher handles the Cloudflare token and reports failures.

## Reading the comparison

- Line coverage is covered lines divided by total lines, including untested files.
- Changes are proposed merge minus base in percentage points. Round only after
  subtraction. The displayed percentages may differ slightly from truncated
  values in the coverage JSON.
- Coverage is informational. There are no minimums or regression gates.
  Reviewers decide what the changes mean.
- Test failures, installation problems and runner failures retain their own job
  statuses. Both revisions can finish independently. The comparison runs
  after failed jobs and keeps available results. Missing or incomplete results,
  failed runs, unexpected SHAs and differing tool versions
  produce **N/A** with a reason for the affected comparison. Measured zero is valid.

## How the jobs work

Each revision gets fresh Node 24 runners and `npm ci` in `src/pwa-sample-app`.
V8 targets JS, JSX, TS and TSX under `src`. Test and spec files,
test setup, declarations, generated files and build output are outside the scope.

## Artifacts and local checks

Download `coverage-master` and `coverage-merge` from the run for up to 14 days.
Each successful job includes Vitest's `tests.json`, `coverage/coverage-summary.json`,
`coverage/cobertura-coverage.xml`, `status.json` and `tools.json`. Failed jobs
upload whatever they produced.

Run `node --test .github/ci/*.test.mjs` at the repository root
to check the comparison logic. For line coverage, use the workflow's Vitest
command with a fresh output directory for each revision.

[Mutation testing](../../src/pwa-sample-app/README.md#local-mutation-testing)
runs only when requested locally. See the [roadmap](../../ROADMAP.md) for
the upcoming browser tests.
