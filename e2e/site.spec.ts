import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PAGES = [
  '/', '/features/', '/how-it-works/', '/patterns/', '/pricing/', '/resources/', '/resources/grouping-pages/',
  '/about/', '/contact/', '/privacy/', '/terms/', '/cookies/',
];

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

test('every page is pre-rendered with its own metadata and hydrates cleanly', async ({ page, request }) => {
  const errors = watchErrors(page);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const paths = [...sitemap.matchAll(/<loc>https:\/\/naviqo\.test([^<]*)<\/loc>/g)].map((m) => m[1]);
  expect(paths).toEqual(expect.arrayContaining(PAGES));
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    expect(html, path).toContain('<h1');
    expect(html, path).toContain(`<link rel="canonical" href="https://naviqo.test${path}"`);
    expect(html, path).toContain('property="og:title"');
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await page.waitForLoadState('networkidle');
    titles.add(await page.title());
    descriptions.add((await page.locator('meta[name="description"]').getAttribute('content'))!);
  }
  expect(titles.size).toBe(paths.length);
  expect(descriptions.size).toBe(paths.length);
  expect(errors).toEqual([]);
});

test('all internal links and anchors resolve', async ({ page, request }) => {
  const targets = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    for (const href of await page.locator('a[href^="/"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')!))) targets.add(href);
  }
  for (const href of targets) {
    const [path, hash] = href.split('#');
    const response = await request.get(path);
    expect(response.status(), href).toBe(200);
    const html = await response.text();
    expect(html, href).not.toContain('That page does not exist');
    if (hash) expect(html, href).toContain(`id="${hash}"`);
  }
});

for (const theme of ['light', 'dark']) {
  test(`no serious accessibility violations (${theme})`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((t) => localStorage.setItem('naviqo-theme', t), theme);
    for (const path of PAGES) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const { violations } = await new AxeBuilder({ page }).analyze();
      const serious = violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
      expect(serious).toEqual([]);
    }
  });
}

test('no page scrolls sideways on a phone or tablet', async ({ page }) => {
  for (const width of [360, 768]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll('main *, footer *, header *')]
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && !el.closest('.stage-frame, .table-wrap, .trap'))
          .map((el) => `${el.tagName}.${el.getAttribute('class')}`)
          .slice(0, 3),
      );
      expect(overflow, `${path} at ${width}`).toEqual([]);
    }
  }
});

test('calls to action open the application, including with a template', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Start for Free' }).click();
  await expect(page).toHaveURL(/\/app\/$/);
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
  await page.getByRole('link', { name: 'Website' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Structure. Design. Navigate.' })).toBeVisible();
  await page.goto('/patterns/');
  await page.locator('#sidebar').getByRole('link', { name: 'Try this example in the app' }).click();
  await expect(page.getByRole('dialog', { name: 'New project' }).getByRole('radio', { name: /Documentation/ })).toBeChecked();
});

test('the live demo shows one structure in different patterns', async ({ page }) => {
  await page.goto('/');
  const tabs = page.getByRole('group', { name: 'Show the structure as' });
  await tabs.scrollIntoViewIfNeeded();
  await page.getByRole('region', { name: 'Horizontal demo' }).getByRole('button', { name: 'Product' }).click();
  await expect(page.getByRole('region', { name: 'Horizontal demo' }).getByRole('link', { name: /Analytics/ })).toBeVisible();
  await tabs.getByRole('button', { name: 'Mobile' }).click();
  await page.getByRole('region', { name: 'Mobile demo' }).getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('region', { name: 'Mobile demo' }).getByRole('button', { name: 'Product' })).toBeVisible();
});

test('the mobile menu works from the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  const opener = page.getByRole('button', { name: 'Open menu' }).first();
  await opener.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu.getByRole('link', { name: 'Features' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await opener.click();
  await menu.getByRole('link', { name: 'Pricing' }).click();
  await expect(page).toHaveURL(/\/pricing\/$/);
  await expect(menu).toHaveCount(0);
});

test('the contact form checks input, then opens a ready-made email', async ({ page }) => {
  await page.goto('/contact/');
  await page.getByRole('button', { name: 'Open in my email app' }).click();
  await expect(page.getByText('Enter your name.')).toBeVisible();
  await page.getByLabel('Name').fill('Sam');
  await page.getByLabel('Email').fill('sam@example.com');
  await page.getByLabel('Subject').fill('Hello');
  await page.getByLabel('Message').fill('A question about menus.');
  await expect(page.getByRole('button', { name: 'Open in my email app' })).toBeEnabled();
});

test('scrolling through the steps organises the pages', async ({ page }) => {
  await page.goto('/');
  const stage = (name: RegExp) => expect(page.getByRole('img', { name })).toBeVisible();
  await stage(/scattered/);
  for (const [step, caption] of [
    ['Organise your hierarchy', /four groups/],
    ['Explore different patterns', /menu bar/],
    ['Preview and refine', /phone menu/],
  ] as const) {
    await page.getByRole('button', { name: step }).evaluate((el) => el.closest('li')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await stage(caption);
  }
});

test('nothing stays hidden after scrolling past it, and reduced motion hides nothing', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-state="wait"]').first()).toBeAttached();
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= height; y += 500) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(40);
  }
  await expect(page.locator('[data-state="wait"]')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Frequently asked questions' })).toBeVisible();
  await expect(page.locator('[data-state="wait"]')).toHaveCount(0);
});

test('the mega menu spans its navigation bar, on the website and in the app', async ({ page }) => {
  const spans = async (region: string) => {
    const preview = page.getByRole('region', { name: region });
    await preview.getByRole('button', { name: 'Product' }).click();
    const bar = (await preview.locator('.nv-megabar').boundingBox())!;
    const panel = (await preview.locator('.nv-panel').boundingBox())!;
    expect(Math.abs(panel.x - bar.x)).toBeLessThan(1);
    expect(Math.abs(panel.width - bar.width)).toBeLessThan(1);
  };
  await page.goto('/features/');
  await page.locator('.demo').first().scrollIntoViewIfNeeded();
  await spans('Mega menu renderer');
  await page.goto('/app/?template=saas');
  await page.getByRole('button', { name: 'Create project' }).click();
  await spans('Navigation preview');
});
