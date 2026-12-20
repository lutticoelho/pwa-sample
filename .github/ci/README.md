# Reviewing PR tests and coverage

[PR tests and coverage](../workflows/pr-tests.yml) runs when a pull request targeting
`master` opens, reopens or receives new commits. A new run cancels older work on the same PR.
The workflow uses read-only repository access and needs no deployment credentials.

Open the Actions run summary to see the UTC report time, PR diff, head commit,
two measured commits, test counts and line coverage. The proposed merge includes
the base branch changes that GitHub combined with the PR. The workflow uses the
event’s base SHA, so a later push to `master` cannot silently change the comparison.

Each revision gets a clean checkout on a separate runner, Node 24, `npm ci` and
the same Vitest CLI options in `src/pwa-sample-app`. V8 includes untested JS, JSX,
TS and TSX under `src`. Test and spec files, test setup, declarations, generated
files and build output are outside the measured scope.

## Reading the comparison

The summary divides covered lines by total lines for each revision. The change is
the proposed merge percentage minus the base percentage, rounded only after
subtraction. The displayed percentages are rounded to two places, so they may
differ slightly from truncated values in the JSON report.

- Coverage has no minimum or regression gate. Reviewers decide what the change means.
- A failing test, dependency installation or runner error keeps its own failed status.
  Both revisions can finish independently. The comparison still runs after a failed job.
- Missing or incomplete results, failed runs, unexpected SHAs and mismatched Node,
  Vitest or coverage provider versions produce **N/A** with a reason. Available counts
  remain visible for diagnosis. A measured zero remains zero.

## Artifacts and maintenance

Download `coverage-master` and `coverage-merge` from the run for up to 14 days.
Each successful job includes `tests.json`, `coverage/coverage-summary.json`,
`coverage/cobertura-coverage.xml`, `status.json` and `tools.json`.
A failed job publishes the files it produced. The status records the SHA and
installation and test outcomes. The tools file lists Node, Vitest and the V8 provider versions.

Run `node --test .github/ci/coverage-report.test.mjs` from the repository root to
check the comparison logic. App developers can continue to run `npm test` in the
app directory. For an exact coverage reproduction use the workflow’s Vitest command
with a fresh output directory for each revision.

The PR comment, mutation score, preview and browser suite are planned in the
[remaining P4 steps](../../ROADMAP.md).
