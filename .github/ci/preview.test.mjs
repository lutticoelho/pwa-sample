import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { summary } from './coverage-report.mjs';
import { current, note, prepare, release, update, urls, verify } from './preview.mjs';

const env = {
  GITHUB_EVENT_NAME: 'workflow_run',
  GITHUB_SERVER_URL: 'https://github.com',
  GITHUB_REPOSITORY: 'example/app',
  GITHUB_RUN_ID: '43',
  SOURCE_RUN: '42',
  PR: '7',
  HEAD_SHA: 'a'.repeat(40),
  BASE_SHA: 'b'.repeat(40),
  MERGE_SHA: 'c'.repeat(40),
  PUBLISH_STATUS: 'success',
  PREVIEW_ALIAS: 'https://pr-7-pwa-sample-preview.example.workers.dev',
  PREVIEW_VERSION: 'https://1234abcd-pwa-sample-preview.example.workers.dev',
};
const expected = { version: '2.7.0', commit: 'aaaaaaaa', buildDate: '2026-12-20T12:00:00.000Z' };

test('only the expected open same-repository PR head qualifies', () => {
  const pr = {
    state: 'open',
    base: { ref: 'master' },
    head: { repo: { full_name: env.GITHUB_REPOSITORY }, sha: env.HEAD_SHA },
    user: { login: 'dev' },
  };
  assert.ok(current(pr, env));
  for (const change of [
    { state: 'closed' },
    { base: { ref: 'other' } },
    { head: { ...pr.head, sha: env.BASE_SHA } },
    { head: { ...pr.head, repo: { full_name: 'fork/app' } } },
    { head: { ...pr.head, repo: null } },
    { user: { login: 'dependabot[bot]' } },
  ])
    assert.equal(current({ ...pr, ...change }, env), false);
});

test('staging checks the release, rejects special files and uses trusted routing headers', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'preview-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const build = join(root, 'build');
  mkdirSync(build);
  mkdirSync(join(root, 'public'));
  writeFileSync(join(root, 'public/_headers'), '/version.json\n  Cache-Control: no-store\n');
  writeFileSync(join(build, 'index.html'), 'test');
  writeFileSync(join(build, '_headers'), 'untrusted');
  writeFileSync(join(build, 'version.json'), JSON.stringify(expected));
  assert.throws(() => prepare(root, env.BASE_SHA), /metadata/);
  prepare(root, env.HEAD_SHA);
  assert.deepEqual(release(build, env.HEAD_SHA), expected);
  assert.match(readFileSync(join(build, '_headers'), 'utf8'), /no-store[\s\S]+noindex/);
  for (const entry of ['wrangler.toml', '.env', '_redirects', '_worker.js']) {
    writeFileSync(join(build, entry), 'test');
    assert.throws(() => prepare(root, env.HEAD_SHA), /Unexpected/);
    rmSync(join(build, entry));
  }
  if (process.platform !== 'win32') {
    symlinkSync(join(root, 'public/_headers'), join(build, 'link'));
    assert.throws(() => prepare(root, env.HEAD_SHA), /Unexpected/);
  }
});

test('only matching Wrangler version and alias URLs on the preview Worker are accepted', () => {
  const record = {
    type: 'version-upload',
    worker_name: 'pwa-sample-preview',
    version_id: '1234abcd-1234-1234-1234-123456789abc',
    preview_url: env.PREVIEW_VERSION,
    preview_alias_url: env.PREVIEW_ALIAS,
  };
  const output = (change) => '{"type":"other"}\n' + JSON.stringify({ ...record, ...change }) + '\n';
  assert.deepEqual(urls(output({}), '7'), {
    alias: env.PREVIEW_ALIAS,
    version: env.PREVIEW_VERSION,
  });
  for (const change of [
    { worker_name: 'pwa-sample' },
    { preview_url: undefined },
    { preview_alias_url: undefined },
    { preview_url: 'https://wrong.example' },
    { preview_alias_url: env.PREVIEW_ALIAS + '/path' },
    { version_id: 'ffffffff' },
    { preview_alias_url: env.PREVIEW_ALIAS.replace('example', 'other') },
  ]) {
    assert.throws(() => urls(output(change), '7'), /URLs/);
  }
  assert.throws(() => urls(output({}), '8'), /URLs/);
});

test('a stale version is retried and matching the short commit alone is insufficient', async () => {
  let calls = 0;
  const wait = async () => {};
  await verify(
    env.PREVIEW_ALIAS,
    expected,
    async (url, init) => {
      assert.equal(url, env.PREVIEW_ALIAS + '/version.json');
      assert.equal(init.redirect, 'error');
      calls++;
      if (calls === 1) throw new Error('DNS');
      if (calls === 2) return new Response('', { status: 404 });
      if (calls === 3) return Response.json({ ...expected, buildDate: 'stale' });
      return Response.json(expected);
    },
    wait
  );
  assert.equal(calls, 4);
  await assert.rejects(
    verify(
      env.PREVIEW_VERSION,
      expected,
      async () => Response.json({ ...expected, commit: 'wrong' }),
      wait
    ),
    /Unable to verify/
  );
});

test('disabled and failed builds preserve the coverage report without advertising a preview', () => {
  for (const state of [undefined, 'skipped', 'failure']) {
    const body = summary({ ...env, PREVIEW_BUILD: state });
    assert.match(body, /Lines covered/);
    if (state === 'failure') assert.match(body, /Build failed/);
    else assert.doesNotMatch(body, /preview/i);
    assert.ok(!body.includes('workers.dev'));
  }
});

test('one report is updated in place, ignores stale results and removes links on close', () => {
  const pending =
    '<!-- pwa-samples:pr-tests -->\n' +
    summary({ ...env, PR_NUMBER: env.PR, GITHUB_RUN_ID: env.SOURCE_RUN, PREVIEW_BUILD: 'success' });
  const ready = update(pending, env, note(env));
  assert.ok(ready.includes(env.PREVIEW_ALIAS) && ready.includes(env.PREVIEW_VERSION));
  assert.match(ready, /Lines covered/);
  assert.equal(update(ready, env, note(env)), ready);
  assert.equal(update(ready, { ...env, SOURCE_RUN: '99' }, note(env)), undefined);
  assert.equal(update('user text', env, note(env)), undefined);
  const failed = update(ready, env, note({ ...env, PUBLISH_STATUS: 'failure' }));
  assert.match(failed, /verification failed/);
  assert.doesNotMatch(failed, /workers.dev/);
  const close = { ...env, GITHUB_EVENT_NAME: 'pull_request_target', SOURCE_RUN: '' };
  const inactive = update(ready, close, note(close));
  assert.match(inactive, /Inactive/);
  assert.doesNotMatch(inactive, /workers.dev/);
});

test('local browser checks report a target and keep a failed preview build visible', () => {
  const local = {
    ...env,
    PUBLISH_STATUS: undefined,
    BROWSER_STATUS: 'success',
    BROWSER_COUNTS: '5/0/0',
  };
  const text = summary({ ...local, PREVIEW_BUILD: 'failure' });
  assert.match(text, /Build failed/);
  assert.match(text, /5 passed, 0 failed, 0 skipped.*local Wrangler.*aaaaaaaa/);
  const disabled = summary({ ...local, PREVIEW_BUILD: 'skipped' });
  assert.match(disabled, /Playwright.*local Wrangler/);
  assert.doesNotMatch(disabled, /Cloudflare preview/);
});

test('a failed browser run is visible even when the exact preview was verified', () => {
  const message = note({ ...env, BROWSER_STATUS: 'failure', BROWSER_COUNTS: '4/1/0' });
  assert.ok(message.includes(env.PREVIEW_VERSION));
  assert.match(message, /Playwright.*Failed.*4 passed, 1 failed.*verified Cloudflare version/);
  const noReport = note({ ...env, BROWSER_STATUS: 'failure', BROWSER_COUNTS: 'invalid' });
  assert.match(noReport, /\[Failed\]/);
  assert.doesNotMatch(noReport, /invalid|0 passed/);
});

test('a local pass cannot hide a failed upload, and reruns replace both lines', () => {
  const pending = '<!-- pwa-samples:pr-tests -->\n<!-- worker-preview:42 -->\nPending';
  const ready = update(pending, env, note({ ...env, BROWSER_STATUS: 'success' }));
  const fallback = update(
    ready,
    env,
    note({ ...env, PUBLISH_STATUS: 'failure', BROWSER_STATUS: 'success', BROWSER_COUNTS: '5/0/0' })
  );
  assert.match(fallback, /Upload or verification failed/);
  assert.match(fallback, /Playwright.*Passed.*local Wrangler/);
  assert.doesNotMatch(fallback, /workers.dev/);
  assert.equal(fallback.match(/Playwright/g).length, 1);
  const close = { ...env, GITHUB_EVENT_NAME: 'pull_request_target' };
  const closed = update(fallback, close, note(close));
  assert.match(closed, /Inactive/);
  assert.doesNotMatch(closed, /Playwright/);
});
