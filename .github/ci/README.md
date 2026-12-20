# Reviewing PR checks

[PR tests and coverage](../workflows/pr-tests.yml) runs when a PR targeting
`master` opens, reopens or receives new commits. A new run cancels older work on
the same PR. Each run measures the event's exact base SHA and GitHub's proposed
merge SHA, so a later push to `master` cannot change the baseline mid-run.

The Actions summary links the PR diff, head, both measured commits and the run
artifacts. It includes the UTC comparison time and the test outcomes. For
same-repository PRs, a separate job updates one marked GitHub Actions bot comment.
It skips stale heads, closed PRs, forks and Dependabot. If GitHub denies the write,
use the same report in Actions. Only the comment job requests PR write access.
It has no checkout and sends the report as data. The test and comparison jobs
use read-only access. No deployment credentials are needed.

## Reading the comparison

- Line coverage is covered lines divided by total lines, including untested files.
- The mutation score comes from Stryker's overall metrics. It counts killed and
  timed-out mutants as detected. The denominator also includes surviving and
  uncovered mutants. Invalid and ignored mutants are shown separately.
- Changes are proposed merge minus base in percentage points. Round only after
  subtraction. The displayed percentages may differ slightly from truncated
  values in the coverage JSON.
- Both metrics are informational. There are no minimums or regression gates.
  Reviewers decide what the changes mean.
- Test failures, installation problems and runner failures retain their own job
  statuses. All four measurements can finish independently. The comparison runs
  after failed jobs and keeps available results. Missing or incomplete results,
  failed runs, unexpected SHAs and differing tool versions or mutation profiles
  produce **N/A** with a reason for the affected comparison. Measured zero is valid.

## How the jobs work

Each revision gets fresh Node 24 runners and `npm ci` in `src/pwa-sample-app`.
V8 and Stryker target JS, JSX, TS and TSX under `src`. Test and spec files,
test setup, declarations, generated files and build output are outside the scope.

Both mutation jobs copy the same [locked profile](mutation/stryker.config.mjs)
from the proposed merge. Its Git tree ID identifies the exact settings, plugin
and dependency lock. The nested installation resolves Vitest from each app's
own lockfile. This keeps mutation tooling out of the production build.

Stryker uses the default mutation operators, per-test coverage and two workers
per revision. The timeout factor is 1.5 with a 5-second allowance. A full run
can take hours. The mutation step has a 335-minute limit, leaving time to upload
diagnostics before the job expires. The [Vite plugin for Stryker](mutation/plugins.mjs)
skips only `import.meta.glob` calls because Vite requires literal arguments at
compile time. The rest of the file and the modules matched by the glob are in scope.

## Artifacts and local checks

Download the following artifacts from the linked run for up to 14 days.
Failed jobs upload whatever they produced. Each artifact includes the revision
and step outcomes in `status.json` and tool identifiers in `tools.json`.

- `coverage-master` and `coverage-merge` contain Vitest's `tests.json`,
  `coverage/coverage-summary.json` and `coverage/cobertura-coverage.xml`.
- `mutation-master` and `mutation-merge` contain `mutation.json`, `mutation.html`
  and Stryker's aggregate `metrics.json`.

Run `node --test .github/ci/coverage-report.test.mjs` at the repository root
to check the comparison logic. For line coverage, use the workflow's Vitest
command with a fresh output directory for each revision. To check mutation
compatibility from a clean checkout, run the following in Bash with Node 24.

```bash
cd src/pwa-sample-app
npm ci
mkdir -p .mutation-tools
cp ../../.github/ci/mutation/* .mutation-tools/
npm ci --prefix .mutation-tools --legacy-peer-deps --ignore-scripts
.mutation-tools/node_modules/.bin/stryker run .mutation-tools/stryker.config.mjs --dryRunOnly
```

Remove `--dryRunOnly` for the complete mutation run. See the
[roadmap](../../ROADMAP.md) for the preview and browser test phases.
