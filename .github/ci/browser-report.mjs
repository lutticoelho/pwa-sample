// Use only job conclusions and numeric totals from the browser runner.
export function browserNote(env) {
  if (!env.BROWSER_STATUS || env.BROWSER_STATUS === 'skipped') return '';
  const run = `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`;
  const target =
    env.PUBLISH_STATUS === 'success' && env.PREVIEW_VERSION
      ? 'verified Cloudflare version'
      : 'local Wrangler';
  const state = env.BROWSER_STATUS === 'success' ? 'Passed' : 'Failed';
  const counts = /^(\d+)\/(\d+)\/(\d+)$/.exec(env.BROWSER_COUNTS);
  const totals = counts ? ` (${counts[1]} passed, ${counts[2]} failed, ${counts[3]} skipped)` : '';
  return `**Playwright (Chromium)** · [${state}${totals}](${run}) on ${target} · \`${env.HEAD_SHA.slice(0, 8)}\``;
}
