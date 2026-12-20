import { test, expect } from '@playwright/test';

test.beforeAll(async ({ request }) => {
  const response = await request.get('/version.json', { maxRedirects: 0 });
  expect(response.ok()).toBeTruthy();
  const release = await response.json();
  expect(release.commit).toMatch(/^[a-f0-9]{8}$/);
  if (process.env.SMOKE_SHA) expect(release.commit).toBe(process.env.SMOKE_SHA.slice(0, 8));
});

async function openStorage(page) {
  await page.goto('/');
  const catalog = page.getByRole('navigation', { name: 'Features' }).filter({ visible: true });
  await catalog.getByRole('link', { name: 'Local storage', exact: true }).click();
  await expect(page).toHaveURL('/localstorage');
  await expect(page.getByRole('heading', { name: 'Local storage', level: 1 })).toBeVisible();
}

test('catalog navigation and direct reload show a working demo and its source', async ({
  page,
}) => {
  await openStorage(page);
  await page.reload();
  await expect(page.getByLabel('Text to save')).toBeEditable();
  await expect(page.getByLabel('JavaScript example')).toContainText('localStorage.setItem');
});

test('saved data and the selected theme survive an offline navigation', async ({
  page,
  context,
}) => {
  await page.goto('/localstorage');
  const dark = page.getByRole('button', { name: 'Dark mode' });
  await dark.click();
  await expect(dark).toHaveAttribute('aria-pressed', 'true');
  const message = 'Offline sample — São Paulo';
  await page.getByLabel('Text to save').fill(message);
  await page.getByRole('button', { name: 'Save locally' }).click();
  const item = page.getByText(message, { exact: true });
  await expect(item).toBeVisible();
  await expect(page.getByText('This page is ready for offline use.')).toBeVisible({
    timeout: 25_000,
  });
  // The first page may have installed the service worker without being controlled by it.
  await context.setOffline(true);
  const response = await page.reload({ waitUntil: 'domcontentloaded' });
  expect(response.fromServiceWorker()).toBe(true);
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  await expect(item).toBeVisible();
  await expect(dark).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the downloaded sample round-trips through the file picker', async ({ page }, testInfo) => {
  await page.goto('/file-handling');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download sample' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('hello.pwasample');
  const path = testInfo.outputPath('hello.pwasample');
  await download.saveAs(path);
  const choose = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose file' }).click();
  await (await choose).setFiles(path);
  const result = page.getByRole('region', { name: 'File contents' });
  await expect(result.getByRole('heading')).toHaveText('hello.pwasample');
  await expect(result.locator('pre')).toContainText('Hello from PWA Samples!');
});

test('the protocol handler strips the query and displays special characters as text', async ({
  page,
}) => {
  const message = 'Olá + 100% & <b>plain text</b> %2B';
  const url = 'web+pwasamples://demo/open?' + new URLSearchParams({ message });
  await page.goto('/protocol-handling?' + new URLSearchParams({ url }));
  await expect(page).toHaveURL('/protocol-handling');
  const result = page.getByRole('region', { name: 'Protocol result' });
  await expect(result.getByText(message, { exact: true })).toBeVisible();
  await expect(result.locator('b')).toHaveCount(0);
});

test.describe('narrow mobile screen', () => {
  test.use({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true });
  test('open View code and return to the demo without horizontal page overflow', async ({
    page,
  }) => {
    await openStorage(page);
    await page.getByRole('button', { name: 'View code' }).tap();
    await expect(page.getByLabel('JavaScript example')).toBeVisible();
    await expect(page.getByLabel('Text to save')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360
    );
    await page.getByRole('button', { name: 'Try it' }).tap();
    await expect(page.getByLabel('Text to save')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360
    );
  });
});
