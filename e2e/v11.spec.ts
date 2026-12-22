import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/app/?template=saas');
  await page.getByRole('button', { name: 'Create project' }).click();
});
test.afterEach(() => expect(errors).toEqual([]));

const tab = (page: Page, name: RegExp | string) => page.getByRole('tab', { name }).click();
const preview = (page: Page) => page.getByRole('region', { name: 'Navigation preview' });

test('arranging the mega menu visually changes the live preview', async ({ page }) => {
  await tab(page, 'Mega');
  await page.getByRole('button', { name: /Arrange columns visually/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Mega menu builder' });
  await dialog.getByRole('button', { name: 'Move Platform to the next column' }).click();
  await expect(dialog.getByRole('region', { name: 'Column 2' })).toContainText('Platform');
  await page.keyboard.press('Escape');
  await preview(page).getByRole('button', { name: /^Product/ }).click();
  await expect(preview(page).locator('.nv-lane[data-column]')).not.toHaveCount(0);
});

test('a visual style changes the look and never the menu', async ({ page }) => {
  const labels = () => preview(page).getByRole('button').allTextContents();
  const before = await labels();
  await tab(page, 'Ideas');
  await page.getByRole('button', { name: 'Apply Minimal style' }).click();
  await expect(preview(page).locator('.nv-bar')).toBeVisible();
  expect(await labels()).toEqual(before);
});

test('the width slider switches layouts at the breakpoints', async ({ page }) => {
  await page.getByLabel('Preview width').fill('400');
  await expect(preview(page).getByRole('button', { name: 'Open menu' })).toBeVisible();
  await page.getByLabel('Preview width').fill('1300');
  await expect(preview(page).getByRole('button', { name: 'Open menu' })).toHaveCount(0);
});

test('the audit explains a problem and the fix removes it', async ({ page }) => {
  await tab(page, 'Design');
  await page.getByText('Hover, focus and active', { exact: true }).click();
  await page.getByLabel('Focus style', { exact: true }).selectOption('none');
  await tab(page, /Checks/);
  await expect(page.getByText('Keyboard focus is invisible')).toBeVisible();
  await page.getByText('Why it matters and how to fix it').first().click();
  await expect(page.getByText('Suggested fix.').first()).toBeVisible();
  await tab(page, 'Design');
  await page.getByText('Hover, focus and active', { exact: true }).click();
  await page.getByLabel('Focus style', { exact: true }).selectOption('ring');
  await tab(page, /Checks/);
  await expect(page.getByText('Keyboard focus is invisible')).toHaveCount(0);
});

test('searchable icons can be picked and the picker closes with Escape', async ({ page }) => {
  await page.getByRole('region', { name: 'Navigation layers' }).getByText('Pricing').click();
  await tab(page, 'Item');
  await page.getByRole('button', { name: /^Icon/ }).click();
  await page.getByRole('searchbox', { name: 'Search icons' }).fill('wallet');
  await page.getByRole('button', { name: 'wallet' }).click();
  await expect(page.getByRole('dialog', { name: 'Choose an icon' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Icon/ })).toContainText('wallet');
  await page.getByRole('button', { name: /^Icon/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Choose an icon' })).toHaveCount(0);
});

test('an image uploads locally and is resized before it is stored', async ({ page }) => {
  await page.getByRole('region', { name: 'Navigation layers' }).getByText('Pricing').click();
  await tab(page, 'Item');
  // A 2000×1000 PNG made in the page, so no fixture file is needed.
  const png = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = 2000; c.height = 1000;
    const x = c.getContext('2d')!;
    x.fillStyle = '#4f3fd1'; x.fillRect(0, 0, 2000, 1000);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.getByTestId('image-upload').setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect(page.getByText(/Uploaded image/)).toBeVisible();
  const size = await page.locator('.image-preview img').evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
  expect(size[0]).toBeLessThanOrEqual(720);
  expect(size[0] / size[1]).toBeCloseTo(2, 1);
});

test('V1.0 files import with an upgrade notice, damaged files are explained', async ({ page }) => {
  await page.getByRole('button', { name: 'Projects' }).click();
  const v1 = await page.evaluate(() => {
    const project = JSON.parse(JSON.stringify(JSON.parse(localStorage.getItem('naviqo:v1')!).projects[0]));
    project.schemaVersion = 1;
    for (const l of [project.layout]) { delete l.iconPlacement; delete l.breakpoints; delete l.mega; }
    return JSON.stringify(project);
  });
  await page.getByRole('button', { name: 'Backup & import' }).click();
  await page.getByRole('menuitem', { name: 'Import JSON' }).click();
  await page.getByTestId('import-input').setInputFiles({ name: 'v1.json', mimeType: 'application/json', buffer: Buffer.from(v1) });
  await expect(page.getByText(/upgraded to schema 3/)).toBeVisible();
  const bad = JSON.stringify({ ...JSON.parse(v1), layout: { brand: 5 } });
  await page.getByTestId('import-input').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(bad) });
  await expect(page.getByRole('alert').first()).toContainText('Import failed');
  await expect(page.getByRole('button', { name: 'Add project' })).toBeDisabled();
});

test('the new panels have no automatically detectable accessibility violations', async ({ page }) => {
  for (const name of ['Design', 'Mega', 'Ideas', /Checks/] as const) {
    await tab(page, name);
    const results = await new AxeBuilder({ page }).include('.inspector').analyze();
    expect(results.violations.map((v) => `${name}: ${v.id} ${v.nodes.map((n) => n.html.slice(0, 120)).join(' | ')}`)).toEqual([]);
  }
  await tab(page, 'Mega');
  await page.getByRole('button', { name: /Arrange columns visually/ }).click();
  await page.waitForTimeout(500); // let the dialog finish fading in
  const dialog = await new AxeBuilder({ page }).include('[role=dialog]').analyze();
  expect(dialog.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 140) + ' ' + (n.any[0]?.message ?? '')).join(' | ')}`)).toEqual([]);
});

test('sticky and floating headers stay in view when the preview scrolls; static ones scroll away', async ({ page }) => {
  const stage = preview(page);
  const barTop = () => stage.locator('.nv-bar').evaluate((bar) => bar.getBoundingClientRect().top - bar.closest('.stage')!.getBoundingClientRect().top);
  const scroll = () => stage.evaluate((el) => { el.scrollTop = 400; });
  await scroll();
  expect(await barTop()).toBeLessThan(-100); // default: static, scrolled out of view

  await tab(page, 'Design');
  await page.getByText('Header', { exact: true }).click();
  for (const position of ['sticky', 'floating']) {
    await page.getByLabel('Position', { exact: true }).selectOption(position);
    await scroll();
    const top = await barTop();
    expect(top, position).toBeGreaterThanOrEqual(0);
    expect(top, position).toBeLessThan(20);
  }
  await expect(page.getByText(/scroll the preview to see the floating header/i)).toBeVisible();

  // The mega panel still opens against a sticky bar.
  await preview(page).getByRole('button', { name: /^Product/ }).click();
  await expect(preview(page).locator('.nv-panel')).toBeVisible();
});
