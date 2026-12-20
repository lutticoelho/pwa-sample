import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compare, measurement, summary } from './coverage-report.mjs';

const env = {
  BASE_SHA: 'a'.repeat(40),
  HEAD_SHA: 'b'.repeat(40),
  MERGE_SHA: 'c'.repeat(40),
  GITHUB_SERVER_URL: 'https://github.com',
  GITHUB_REPOSITORY: 'example/app',
  GITHUB_RUN_ID: '42',
  PR_NUMBER: '7',
};

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'coverage-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function save(revision, name, data) {
    const dir = join(root, 'coverage-' + revision);
    mkdirSync(join(dir, 'coverage'), { recursive: true });
    writeFileSync(join(dir, name), JSON.stringify(data));
  }
  function record(revision, covered, total) {
    const sha = revision === 'master' ? env.BASE_SHA : env.MERGE_SHA;
    save(revision, 'status.json', { sha, install: 'success', tests: 'success' });
    save(revision, 'tools.json', ['v24.1.0', '5.1.2', '5.1.2']);
    save(revision, 'tests.json', {
      success: true,
      numTotalTests: 2,
      numPassedTests: 2,
      numFailedTests: 0,
    });
    save(revision, 'coverage/coverage-summary.json', {
      total: { lines: { covered, total, pct: 0 } },
    });
    return measurement(join(root, 'coverage-' + revision), sha);
  }
  return { root, save, record, report: () => summary(env, root) };
}

test('reports all three commits and the signed delta from counts before rounding', (t) => {
  const { record, report } = fixture(t);
  const base = record('master', 1, 3);
  const merge = record('merge', 2, 3);
  assert.equal(compare(base, merge).change, '+33.33 pp');
  assert.equal(compare(merge, base).change, '-33.33 pp');
  assert.equal(compare(base, base).change, '0.00 pp');
  const output = report();
  for (const sha of [env.BASE_SHA, env.HEAD_SHA, env.MERGE_SHA]) assert.ok(output.includes(sha));
  assert.match(output, /pull\/7\/files/);
  assert.match(output, /33\.33% \(1\/3\)/);
  assert.match(output, /66\.67% \(2\/3\)/);
});

test('a decrease to zero is a valid measurement and has no failure condition', (t) => {
  const { record } = fixture(t);
  assert.deepEqual(compare(record('master', 4, 5), record('merge', 0, 5)), {
    change: '-80.00 pp',
    issues: [],
  });
});

test('missing data keeps the other side visible and never fabricates zero', (t) => {
  const { record, report } = fixture(t);
  record('master', 7, 10);
  assert.match(report(), /70\.00% \(7\/10\) \| N\/A \| \*\*N\/A/);
  assert.match(report(), /Missing report/);
});

test('an installation failure is distinct from a failed test run', (t) => {
  const { record, save, report } = fixture(t);
  record('master', 1, 2);
  save('merge', 'status.json', { sha: env.MERGE_SHA, install: 'failure', tests: 'skipped' });
  assert.match(report(), /installation did not complete/);
  save('merge', 'status.json', { sha: env.MERGE_SHA, install: 'success', tests: 'failure' });
  save('merge', 'tests.json', {
    success: false,
    numTotalTests: 2,
    numPassedTests: 1,
    numFailedTests: 1,
  });
  assert.match(report(), /1 passed, 1 failed/);
  assert.match(report(), /Vitest failed/);
  assert.match(report(), /\*\*N\/A\*\*/);
});

test('invalid counts, a corrupted report and stale SHAs cannot produce a delta', (t) => {
  const { record, root, save, report } = fixture(t);
  record('master', 5, 10);
  for (const pair of [
    [1, 0],
    [11, 10],
    [-1, 2],
    ['4', 5],
  ]) {
    record('merge', ...pair);
    assert.match(report(), /invalid line counts/);
  }
  writeFileSync(join(root, 'coverage-merge', 'coverage', 'coverage-summary.json'), '{');
  assert.match(report(), /\*\*N\/A\*\*/);
  save('merge', 'status.json', { sha: env.HEAD_SHA, install: 'success', tests: 'success' });
  assert.match(report(), /unexpected revision/);
});

test('toolchain changes suppress the delta while retaining individual results', (t) => {
  const { record, save, report } = fixture(t);
  record('master', 1, 2);
  record('merge', 3, 4);
  save('merge', 'tools.json', ['v24.1.0', '6.0.0', '6.0.0']);
  assert.match(report(), /75\.00% \(3\/4\) \| \*\*N\/A/);
  assert.match(report(), /versions differ/);
});

function mutationFixture(t) {
  const fixtureData = fixture(t);
  const { root } = fixtureData;
  function recordMutation(revision, overrides = {}, status = {}, profile = 'same-profile') {
    const dir = join(root, 'mutation-' + revision);
    mkdirSync(dir, { recursive: true });
    const save = (name, data) => writeFileSync(join(dir, name), JSON.stringify(data));
    const sha = revision === 'master' ? env.BASE_SHA : env.MERGE_SHA;
    save('status.json', { sha, install: 'success', mutation: 'success', ...status });
    save('tools.json', ['v24', '5.1.2', '10.2.0', '10.2.0', profile]);
    save('metrics.json', {
      killed: 1,
      timeout: 0,
      survived: 1,
      noCoverage: 1,
      ignored: 2,
      totalInvalid: 1,
      pending: 0,
      totalValid: 3,
      totalMutants: 6,
      mutationScore: (1 / 3) * 100,
      mutationScoreBasedOnCoveredCode: 50,
      ...overrides,
    });
  }
  recordMutation('master');
  recordMutation('merge');
  return { ...fixtureData, recordMutation };
}

test('uses the full Stryker score with uncovered mutants and timeouts before rounding', (t) => {
  const { recordMutation, report } = mutationFixture(t);
  recordMutation('merge', { timeout: 1, survived: 0, mutationScore: (2 / 3) * 100 });
  const text = report();
  assert.match(text, /Mutation score \| 33\.33% \(1\/3\) \| 66\.67% \(2\/3\) \| \*\*\+33\.33 pp/);
  assert.match(text, /Timed out \| 0 \| 1/);
  assert.match(text, /Uncovered \| 1 \| 1/);
  assert.match(text, /Survived \| 1 \| 0/);
  assert.match(text, /actions\/runs\/42/);
});

test('a real zero mutation score is distinct from no valid mutants', (t) => {
  const { recordMutation, report } = mutationFixture(t);
  recordMutation('merge', { killed: 0, survived: 2, mutationScore: 0 });
  assert.match(report(), /0\.00% \(0\/3\) \| \*\*-33\.33 pp/);
  recordMutation('merge', {
    killed: 0,
    survived: 0,
    noCoverage: 0,
    totalValid: 0,
    totalMutants: 3,
  });
  assert.match(report(), /No valid mutants/);
  assert.match(report(), /Mutation score .* N\/A \| \*\*N\/A/);
});

test('partial, inconsistent or failed mutation runs preserve coverage and the other score', (t) => {
  const { record, recordMutation, report } = mutationFixture(t);
  record('master', 1, 2);
  record('merge', 1, 4);
  for (const [metrics, status, reason] of [
    [{ pending: 1 }, {}, /invalid mutant counts/],
    [{ killed: -1 }, {}, /invalid mutant counts/],
    [{ mutationScore: 50 }, {}, /inconsistent mutation score/],
    [{ mutationScore: undefined }, {}, /Missing or inconsistent/],
    [{}, { sha: env.HEAD_SHA }, /unexpected revision/],
    [{}, { install: 'failure' }, /installation did not complete/],
    [{}, { mutation: 'failure' }, /Stryker failed/],
  ]) {
    recordMutation('merge', metrics, status);
    const text = report();
    assert.match(text, reason);
    assert.match(text, /Mutation score \| 33\.33% \(1\/3\) \| N\/A \| \*\*N\/A/);
    assert.match(text, /-25\.00 pp/);
  }
});

test('different mutation profiles preserve both scores and suppress only their delta', (t) => {
  const { recordMutation, report } = mutationFixture(t);
  recordMutation('merge', {}, {}, 'different-profile');
  assert.match(report(), /Mutation score \| 33\.33% \(1\/3\) \| 33\.33% \(1\/3\) \| \*\*N\/A/);
  assert.match(report(), /mutation profile differs/);
});
