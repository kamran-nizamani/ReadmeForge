import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL).origin;
  // Never call GitHub, a backend, or third-party image services in this test.
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.startsWith('/api/')
      ? route.continue()
      : route.abort();
  });
  await page.goto('/');
});

test('rendering imported Markdown removes active markup and preserves the export', async ({ page }) => {
  const unsafe = [
    '<img src="/missing-local-image.png" onerror="document.documentElement.dataset.previewProbe=\'executed\'">',
    '<a href="javascript:void(0)">Unsafe link</a>',
    '<style>.probe { display: none; }</style>',
    '<p class="probe" style="position: fixed">Visible text</p>',
  ].join('\n\n');
  const work = '**bold** [Example](https://example.com)';
  await page.getByLabel('Upload config').setInputFiles({
    name: 'fixture.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ title: 'Safety test', subtitle: unsafe, work })),
  });
  const expected = ['# Safety test', unsafe, work].join('\n\n');
  await expect(page.locator('#output pre')).toHaveText(expected, { useInnerText: true });
  await page.getByRole('button', { name: 'Live preview', exact: true }).click();
  const rendered = page.locator('#output .prose');
  await expect(rendered.getByRole('heading', { name: 'Safety test' })).toBeVisible();
  await expect(rendered.locator('img')).toHaveCount(1);
  expect(await rendered.locator('img').getAttribute('onerror')).toBeNull();
  expect(await page.locator('html').getAttribute('data-preview-probe')).toBeNull();
  expect(await rendered.getByText('Unsafe link').getAttribute('href')).toBeNull();
  await expect(rendered.locator('style')).toHaveCount(0);
  expect(await rendered.getByText('Visible text').getAttribute('style')).toBeNull();
  await expect(rendered.locator('strong')).toHaveText('bold');
  await expect(rendered.getByRole('link', { name: 'Example' })).toHaveAttribute('href', 'https://example.com');

  await page.getByRole('button', { name: 'Code', exact: true }).click();
  expect(await page.locator('#output pre').innerText()).toBe(expected);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download README.md' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('README.md');
  expect(await readFile(await file.path(), 'utf8')).toBe(expected);
});

test('manual Markdown still renders headings, badges and downloads', async ({ page }) => {
  await page.getByLabel('Title', { exact: true }).fill('Example project');
  await page.getByLabel('Subtitle', { exact: true }).fill('A local demonstration');
  await page.getByPlaceholder('Currently working on open-source design tools and community projects.').fill('Build a small developer tool.');
  await page.getByPlaceholder('Search skills').fill('Python');
  await page.locator('label').filter({ has: page.locator('img[alt="Python"]') }).locator('input[type=checkbox]').check();
  const markdown = await page.locator('#output pre').innerText();
  expect(markdown).toContain('# Example project');
  expect(markdown).toContain('## Skills');
  expect(markdown).toContain('![Python](https://img.shields.io/badge/');
  await page.getByRole('button', { name: 'Live preview', exact: true }).click();
  const rendered = page.locator('#output .prose');
  await expect(rendered.getByRole('heading', { name: 'Example project' })).toBeVisible();
  await expect(rendered.getByRole('heading', { name: 'Skills' })).toBeVisible();
  await expect(rendered.getByRole('img', { name: 'Python' })).toHaveAttribute('src', /https:\/\/img\.shields\.io\/badge\//);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download README.md' }).click();
  expect(await readFile(await (await pending).path(), 'utf8')).toBe(markdown);
});
