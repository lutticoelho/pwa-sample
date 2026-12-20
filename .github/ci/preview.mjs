import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { browserNote } from './browser-report.mjs';

const app = 'src/pwa-sample-app';
const worker = 'pwa-sample-preview';
const marker = '<!-- pwa-samples:pr-tests -->';
const read = (path) => readFileSync(path, 'utf8');

export function current(pr, env) {
  return (
    pr.state === 'open' &&
    pr.base.ref === 'master' &&
    pr.head.repo?.full_name === env.GITHUB_REPOSITORY &&
    pr.head.sha === env.HEAD_SHA &&
    pr.user.login !== 'dependabot[bot]'
  );
}

export function release(directory, sha) {
  const data = JSON.parse(read(join(directory, 'version.json')));
  // The app uses the same eight-character commit in the UI and version.json.
  if (data.commit !== sha.slice(0, 8) || !data.version || !data.buildDate) {
    throw new Error('Preview metadata does not match the requested PR head');
  }
  return data;
}

export function prepare(root, sha) {
  const build = join(root, 'build');
  // The only inputs from the PR are data files in build/. Keep publishing rules trusted.
  for (const entry of readdirSync(build, { withFileTypes: true, recursive: true })) {
    if (
      (!entry.isFile() && !entry.isDirectory()) ||
      entry.name.startsWith('.') ||
      /^(?:_redirects|_worker\.js|_routes\.json|wrangler\.(?:jsonc?|toml))$/i.test(entry.name)
    ) {
      throw new Error('Unexpected entry in preview assets');
    }
  }
  release(build, sha);
  if (!read(join(build, 'index.html')).trim()) throw new Error('Empty preview index');
  const headers = read(join(root, 'public/_headers'));
  writeFileSync(join(build, '_headers'), headers + '\n/*\n  X-Robots-Tag: noindex, nofollow\n');
  writeFileSync(join(build, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
}

export function urls(output, pr) {
  const upload = output
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line))
    .findLast((entry) => entry.type === 'version-upload');
  const prefix = upload?.version_id?.slice(0, 8);
  const alias = upload?.preview_alias_url;
  const version = upload?.preview_url;
  const domain = alias?.match(
    /^https:\/\/pr-\d+-pwa-sample-preview\.([a-z0-9-]+)\.workers\.dev$/
  )?.[1];
  if (
    upload?.worker_name !== worker ||
    !domain ||
    !/^[0-9a-f]{8}$/.test(prefix) ||
    alias !== `https://pr-${pr}-${worker}.${domain}.workers.dev` ||
    version !== `https://${prefix}-${worker}.${domain}.workers.dev`
  ) {
    throw new Error(
      'Expected preview Worker URLs missing or invalid. Check Version URLs on pwa-sample-preview.'
    );
  }
  return { alias, version };
}

export async function verify(origin, expected, request = fetch, wait = sleep) {
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const response = await request(`${origin}/version.json`, {
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) {
        const actual = await response.json();
        if (['commit', 'version', 'buildDate'].every((key) => actual[key] === expected[key]))
          return;
      }
    } catch {
      // A new workers.dev hostname can take time to resolve and serve the version.
    }
    if (attempt < 7) await wait(3000);
  }
  throw new Error(`Unable to verify ${origin}/version.json for ${expected.commit}`);
}

export function note(env) {
  if (env.GITHUB_EVENT_NAME === 'pull_request_target') {
    return '**Cloudflare preview** · Inactive. This PR is closed. Previously issued URLs may still work.';
  }
  const run = `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`;
  const preview =
    env.PUBLISH_STATUS === 'success' && env.PREVIEW_VERSION && env.PREVIEW_ALIAS
      ? `**Cloudflare preview** · [Open preview for PR #${env.PR}](${env.PREVIEW_ALIAS}) · [Verified build \`${env.HEAD_SHA.slice(0, 8)}\`](${env.PREVIEW_VERSION})`
      : `**Cloudflare preview** · [Upload or verification failed](${run})`;
  return [preview, browserNote(env)].filter(Boolean).join('  \n');
}

export function update(body, env, message) {
  if (!body.startsWith(marker)) return;
  const section =
    /<!-- worker-preview:(\d+) -->\r?\n[^\n]*(?:\n\*\*Playwright \(Chromium\)\*\*[^\n]*)?/;
  const match = body.match(section);
  if (!match || (env.GITHUB_EVENT_NAME !== 'pull_request_target' && match[1] !== env.SOURCE_RUN))
    return;
  return body.replace(section, `<!-- worker-preview:${match[1]} -->\n${message}`);
}

function github(args) {
  return JSON.parse(
    execFileSync('gh', ['api', ...args], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
  );
}

function report(env, endpoint) {
  const message = note(env);
  appendFileSync(env.GITHUB_STEP_SUMMARY, message + '\n');
  try {
    const pr = github([`${endpoint}/pulls/${env.PR}`]);
    if (env.GITHUB_EVENT_NAME === 'pull_request_target' ? pr.state !== 'closed' : !current(pr, env))
      return;
    let existing;
    for (let page = 1; !existing; page++) {
      const comments = github([`${endpoint}/issues/${env.PR}/comments?per_page=100&page=${page}`]);
      existing = comments.find(
        (c) => c.user?.login === 'github-actions[bot]' && c.body?.startsWith(marker)
      );
      if (comments.length < 100) break;
    }
    if (!existing) return;
    const body = update(existing.body, env, message);
    if (body && body !== existing.body) {
      github([
        '--method',
        'PATCH',
        `${endpoint}/issues/comments/${existing.id}`,
        '-f',
        `body=${body}`,
      ]);
    }
  } catch {
    console.warn('::warning::Could not update the PR comment. See the preview workflow summary.');
  }
}

async function run(command, env) {
  if (!/^[1-9]\d*$/.test(env.PR) || !/^[a-f0-9]{40}$/.test(env.HEAD_SHA))
    throw new Error('Invalid PR identity');
  const endpoint = `repos/${env.GITHUB_REPOSITORY}`;
  if (command === 'prepare') {
    prepare(app, env.HEAD_SHA);
    if (!current(github([`${endpoint}/pulls/${env.PR}`]), env))
      throw new Error('PR closed or superseded');
  } else if (command === 'verify') {
    const expected = release(join(app, 'build'), env.HEAD_SHA);
    const links = urls(read(env.WRANGLER_OUTPUT_FILE_PATH), env.PR);
    await Promise.all(Object.values(links).map((origin) => verify(origin, expected)));
    appendFileSync(env.GITHUB_OUTPUT, `version=${links.version}\nalias=${links.alias}\n`);
  } else if (command === 'report') {
    report(env, endpoint);
  } else throw new Error('Unknown preview command');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await run(process.argv[2], process.env);
}
