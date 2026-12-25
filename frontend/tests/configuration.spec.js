import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL).origin;
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.origin === origin && !url.pathname.startsWith('/api/')
      ? route.continue()
      : route.abort();
  });
  await page.goto('/');
});

const upload = (page, config) => page.getByLabel('Upload config').setInputFiles({
  name: 'configuration.json',
  mimeType: 'application/json',
  buffer: Buffer.from(typeof config === 'string' ? config : JSON.stringify(config)),
});

const downloadConfig = async (page) => {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download config' }).click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe('readmeforge-config.json');
  return JSON.parse(await readFile(await file.path(), 'utf8'));
};

test('malformed configuration never partially replaces the current draft', async ({ page }) => {
  await page.getByLabel('Title', { exact: true }).fill('Keep my draft');
  const preview = page.locator('#output pre');
  const original = await preview.innerText();
  const invalid = [
    '{"title":',
    { title: 'Replace', socialItems: { malformed: true } },
    { title: 'Replace', selectedSkills: { python: 'true' } },
    { title: 'Replace', addOns: { statsCard: 'yes' } },
    { title: 'Replace', skillStyle: 'unknown' },
    { title: 'Replace', socialItems: [{ id: 'github', checked: true, value: 123 }] },
    { title: 'Replace', socialItems: [
      { id: 'github', checked: true, value: 'first' },
      { id: 'github', checked: false, value: 'second' },
    ] },
    { title: 'Replace', username: null },
    ['not a configuration'],
  ];
  for (const config of invalid) {
    await upload(page, config);
    await expect(page.getByRole('alert')).toContainText('Your current form was not changed.');
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Keep my draft');
    expect(await preview.innerText()).toBe(original);
    await expect(page.getByLabel('Upload config')).toHaveValue('');
  }
  await upload(page, { title: 'Recovered' });
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Recovered');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('exported configuration restores empty values and selected options exactly', async ({ page }) => {
  await upload(page, {
    title: 'Saved project',
    subtitle: '',
    work: '',
    username: '',
    selectedSkills: { python: true },
    skillStyle: 'icons',
    addOns: { statsCard: false },
  });
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Saved project');
  const saved = await downloadConfig(page);
  expect(saved.subtitle).toBe('');
  expect(saved.work).toBe('');
  expect(saved.username).toBe('');
  expect(saved.selectedSkills.python).toBe(true);
  expect(saved.skillStyle).toBe('icons');
  const original = await page.locator('#output pre').innerText();
  await upload(page, {
    title: 'Temporary draft',
    subtitle: 'Temporary subtitle',
    work: 'Temporary work',
    username: 'temporary-user',
    selectedSkills: { python: false },
    skillStyle: 'shields',
    addOns: { statsCard: true },
  });
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Temporary draft');
  await upload(page, saved);
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Saved project');
  await expect(page.getByLabel('Subtitle', { exact: true })).toHaveValue('');
  await expect(page.getByPlaceholder('Currently working on open-source design tools and community projects.')).toHaveValue('');
  await expect(page.getByLabel('GitHub username', { exact: true })).toHaveValue('');
  expect(await page.locator('#output pre').innerText()).toBe(original);
  expect(await downloadConfig(page)).toEqual(saved);
});

test('imported social entries use local catalog metadata and retain the complete form', async ({ page }) => {
  await upload(page, {
    socialItems: [{
      id: 'github', checked: true, value: 'example-user',
      label: 'Forged name', type: 'url', baseUrl: 'https://example.invalid/', logo: 'fake',
    }],
  });
  await expect(page.locator('#output pre')).toContainText('https://github.com/example-user');
  const saved = await downloadConfig(page);
  expect(saved.socialItems.find((item) => item.id === 'github')).toMatchObject({
    id: 'github', checked: true, value: 'example-user', label: 'GitHub',
    type: 'username', baseUrl: 'https://github.com/', logo: 'github',
  });
  expect(saved.socialItems.find((item) => item.id === 'linkedin')).toMatchObject({ checked: false, value: '' });
  await expect(page.locator('#output pre')).not.toContainText('example.invalid');
  await upload(page, { socialItems: [] });
  await expect(page.locator('#output pre')).not.toContainText('Connect with me');
});
