import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

function load(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    // A failed job may leave partial or missing reports.
    return null;
  }
}

const count = (value) => Number.isSafeInteger(value) && value >= 0;

export function measurement(directory, expectedSha) {
  const status = load(join(directory, 'status.json'));
  if (!status || status.sha !== expectedSha) {
    return { tests: 'N/A', issue: 'Missing report or unexpected revision' };
  }
  if (status.install !== 'success') {
    return { tests: 'Not run', issue: 'Setup or installation did not complete' };
  }

  const test = load(join(directory, 'tests.json'));
  const lines = load(join(directory, 'coverage/coverage-summary.json'))?.total?.lines;
  const tools = load(join(directory, 'tools.json'));
  const result = { tests: 'N/A' };

  // Never interpolate free-form values from PR artifacts into the job summary.
  if (
    test &&
    [test.numPassedTests, test.numFailedTests, test.numTotalTests].every(count) &&
    test.numTotalTests > 0 &&
    test.numPassedTests + test.numFailedTests <= test.numTotalTests
  ) {
    const other = test.numTotalTests - test.numPassedTests - test.numFailedTests;
    result.tests =
      `${test.numPassedTests} passed, ${test.numFailedTests} failed` +
      (other ? `, ${other} skipped/todo` : '');
  }

  if (
    count(lines?.covered) &&
    count(lines?.total) &&
    lines.total > 0 &&
    lines.covered <= lines.total
  ) {
    result.ratio = lines.covered / lines.total;
    result.lines = `${(100 * result.ratio).toFixed(2)}% (${lines.covered}/${lines.total})`;
  }

  if (status.tests !== 'success' || test?.success === false || test?.numFailedTests > 0) {
    result.issue = 'Vitest failed or did not finish';
  } else if (test?.success !== true || result.tests === 'N/A') {
    result.issue = 'Incomplete test report';
  } else if (!result.lines) {
    result.issue = 'Missing or invalid line counts';
  } else if (!validTools(tools, 3)) {
    result.issue = 'Missing tool versions';
  } else {
    result.tools = tools;
  }
  return result;
}

export function mutation(directory, expectedSha) {
  const status = load(join(directory, 'status.json'));
  if (!status || status.sha !== expectedSha) {
    return { issue: 'Missing report or unexpected revision' };
  }
  if (status.install !== 'success') {
    return { issue: 'Mutation setup or installation did not complete' };
  }
  if (status.mutation !== 'success') {
    return { issue: 'Stryker failed or did not finish' };
  }

  const metrics = load(join(directory, 'metrics.json'));
  if (!metrics) return { issue: 'Missing Stryker metrics' };
  const {
    killed,
    survived,
    noCoverage,
    timeout,
    pending,
    totalValid,
    mutationScore,
    totalInvalid,
    ignored,
  } = metrics;
  if (
    ![killed, survived, noCoverage, timeout, pending, totalValid, totalInvalid, ignored].every(
      count
    ) ||
    pending !== 0 ||
    totalValid !== killed + survived + noCoverage + timeout ||
    metrics.totalMutants !== totalValid + totalInvalid + ignored
  ) {
    return { issue: 'Incomplete or invalid mutant counts' };
  }

  const result = { killed, survived, noCoverage, timeout, totalInvalid, ignored };
  if (!totalValid) return { ...result, issue: 'No valid mutants' };
  // Cross-check the runner's overall score. The covered-only score omits noCoverage.
  const detected = killed + timeout;
  if (mutationScore !== (detected / totalValid) * 100) {
    return { ...result, issue: 'Missing or inconsistent mutation score' };
  }
  result.score = `${mutationScore.toFixed(2)}% (${detected}/${totalValid})`;
  result.ratio = detected / totalValid;
  const tools = load(join(directory, 'tools.json'));
  if (!validTools(tools, 5)) return { ...result, issue: 'Missing tool versions or profile' };
  return { ...result, tools };
}

function validTools(tools, length) {
  return (
    Array.isArray(tools) &&
    tools.length === length &&
    tools.every((version) => typeof version === 'string' && version.length > 0)
  );
}

export function compare(
  base,
  merge,
  mismatch = 'Node, Vitest or V8 coverage provider versions differ'
) {
  const issues = [];
  if (base.issue) issues.push('master — ' + base.issue);
  if (merge.issue) issues.push('Proposed merge — ' + merge.issue);
  if (!issues.length && JSON.stringify(base.tools) !== JSON.stringify(merge.tools)) {
    issues.push(mismatch);
  }
  if (issues.length) return { change: 'N/A', issues };

  // Compute from counts, since Istanbul's displayed percentages are truncated.
  const delta = Number(((merge.ratio - base.ratio) * 100).toFixed(2));
  return { change: `${delta > 0 ? '+' : ''}${delta.toFixed(2)} pp`, issues };
}

export function summary(env, root = 'results') {
  const base = measurement(join(root, 'coverage-master'), env.BASE_SHA);
  const merge = measurement(join(root, 'coverage-merge'), env.MERGE_SHA);
  const baseline = mutation(join(root, 'mutation-master'), env.BASE_SHA);
  const proposed = mutation(join(root, 'mutation-merge'), env.MERGE_SHA);
  const coverage = compare(base, merge);
  const score = compare(baseline, proposed, 'Node, Vitest, Stryker or mutation profile differs');
  const counts = (label, key) =>
    `| ${label} | ${baseline[key] ?? 'N/A'} | ${proposed[key] ?? 'N/A'} | — |`;
  const repo = `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}`;
  const commit = (sha) => `[${sha.slice(0, 8)}](${repo}/commit/${sha})`;

  return [
    '## PR tests and mutation report',
    '',
    `PR [#${env.PR_NUMBER}](${repo}/pull/${env.PR_NUMBER}/files) · Head ${commit(env.HEAD_SHA)} · ${new Date().toISOString()}`,
    '',
    `| Metric | master ${commit(env.BASE_SHA)} | Proposed merge ${commit(env.MERGE_SHA)} | Change |`,
    '| --- | ---: | ---: | ---: |',
    `| Unit tests | ${base.tests} | ${merge.tests} | — |`,
    `| Lines covered | ${base.lines ?? 'N/A'} | ${merge.lines ?? 'N/A'} | **${coverage.change}** |`,
    `| Mutation score | ${baseline.score ?? 'N/A'} | ${proposed.score ?? 'N/A'} | **${score.change}** |`,
    counts('Killed', 'killed'),
    counts('Survived', 'survived'),
    counts('Uncovered', 'noCoverage'),
    counts('Timed out', 'timeout'),
    counts('Invalid', 'totalInvalid'),
    counts('Ignored', 'ignored'),
    '',
    ...coverage.issues.map((issue) => '- Coverage — ' + issue),
    ...score.issues.map((issue) => '- Mutation — ' + issue),
    '',
    'Both metrics are informational. Changes are in percentage points (pp). The mutation score includes uncovered mutants.',
    `[Run and artifacts](${repo}/actions/runs/${env.GITHUB_RUN_ID}) · Vitest JSON, coverage JSON/XML and Stryker JSON/HTML`,
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(summary(process.env));
}
