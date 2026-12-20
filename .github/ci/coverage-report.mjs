import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { browserNote } from './browser-report.mjs';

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
  } else if (
    !Array.isArray(tools) ||
    tools.length !== 3 ||
    !tools.every((version) => typeof version === 'string' && version.length > 0)
  ) {
    result.issue = 'Missing tool versions';
  } else {
    result.tools = tools;
  }
  return result;
}

export function compare(base, merge) {
  const issues = [];
  if (base.issue) issues.push('master — ' + base.issue);
  if (merge.issue) issues.push('Proposed merge — ' + merge.issue);
  if (!issues.length && JSON.stringify(base.tools) !== JSON.stringify(merge.tools)) {
    issues.push('Node, Vitest or V8 coverage provider versions differ');
  }
  if (issues.length) return { change: 'N/A', issues };

  // Compute from counts, since Istanbul's displayed percentages are truncated.
  const delta = Number(((merge.ratio - base.ratio) * 100).toFixed(2));
  return { change: `${delta > 0 ? '+' : ''}${delta.toFixed(2)} pp`, issues };
}

export function summary(env, root = 'results') {
  const base = measurement(join(root, 'coverage-master'), env.BASE_SHA);
  const merge = measurement(join(root, 'coverage-merge'), env.MERGE_SHA);
  const { change, issues } = compare(base, merge);
  const repo = `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}`;
  const commit = (sha) => `[${sha.slice(0, 8)}](${repo}/commit/${sha})`;

  const browser = browserNote(env);
  const preview =
    env.PREVIEW_BUILD === 'success'
      ? `Assets built for ${commit(env.HEAD_SHA)}. [View publication status](${repo}/actions/workflows/pr-preview.yml).`
      : 'Build failed. See the preview build job.';

  return [
    '## Unit tests and coverage',
    '',
    `PR [#${env.PR_NUMBER}](${repo}/pull/${env.PR_NUMBER}/files) · Head ${commit(env.HEAD_SHA)} · ${new Date().toISOString()}`,
    '',
    `| Metric | master ${commit(env.BASE_SHA)} | Proposed merge ${commit(env.MERGE_SHA)} | Change |`,
    '| --- | ---: | ---: | ---: |',
    `| Unit tests | ${base.tests} | ${merge.tests} | — |`,
    `| Lines covered | ${base.lines ?? 'N/A'} | ${merge.lines ?? 'N/A'} | **${change}** |`,
    '',
    ...issues.map((issue) => '- ' + issue),
    '',
    'Coverage is informational. Changes are in percentage points (pp).',
    `[Run and artifacts](${repo}/actions/runs/${env.GITHUB_RUN_ID}) · Vitest JSON, coverage JSON and Cobertura XML`,
    ...(browser ? ['', browser] : []),
    ...(['success', 'failure'].includes(env.PREVIEW_BUILD)
      ? ['', `<!-- worker-preview:${env.GITHUB_RUN_ID} -->`, `**Cloudflare preview** · ${preview}`]
      : []),
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(summary(process.env));
}
