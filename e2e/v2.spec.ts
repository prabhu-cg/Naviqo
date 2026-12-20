import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { execFileSync } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const errors: string[] = [];
const servers: Server[] = [];
const TYPES: Record<string, string> = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json' };

/** Serves an exported folder over HTTP, as a real site would be, so the browser applies normal security rules. */
async function serve(folder: string): Promise<string> {
  const server = createServer((req, res) => {
    const path = join(folder, new URL(req.url ?? '/', 'http://x').pathname === '/' ? 'index.html' : new URL(req.url ?? '/', 'http://x').pathname);
    try {
      res.setHeader('content-type', TYPES[path.split('.').pop() ?? ''] ?? 'application/octet-stream');
      res.end(readFileSync(path));
    } catch {
      res.statusCode = 404;
      res.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  servers.push(server);
  return `http://127.0.0.1:${(server.address() as { port: number }).port}/`;
}

async function serious(page: Page, include?: string) {
  const builder = new AxeBuilder({ page });
  const scan = await (include ? builder.include(include) : builder).analyze();
  return scan.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => ({ id: v.id, nodes: v.nodes.map((n) => `${n.target.join(' ')} :: ${n.html.slice(0, 140)} :: ${n.any.map((a) => JSON.stringify(a.data)).join('')}`) }));
}
test.afterAll(() => Promise.all(servers.map((s) => new Promise((r) => s.close(r)))));
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/app/');
});
test.afterEach(() => expect(errors).toEqual([]));

async function create(page: Page, template: string) {
  await page.getByRole('button', { name: 'New project' }).click();
  await page.getByRole('radio', { name: new RegExp(template) }).check();
  await page.getByRole('button', { name: 'Create project' }).click();
}

/** Exports from the real interface, unzips the download and returns the folder holding the files. */
async function exportAs(page: Page, format: RegExp): Promise<string> {
  await page.getByRole('button', { name: 'Export code' }).click();
  const dialog = page.getByRole('dialog', { name: 'Export code' });
  await dialog.getByRole('radio', { name: format }).check();
  await expect(dialog.getByText(/Checked: \d+ files/)).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: /Download ZIP/ }).click()]);
  const dir = mkdtempSync(join(tmpdir(), 'naviqo-export-'));
  const zip = join(dir, 'export.zip');
  await download.saveAs(zip);
  execFileSync('unzip', ['-q', zip, '-d', dir]);
  return join(dir, download.suggestedFilename().replace(/\.zip$/, ''));
}

test('the exported HTML works in a real browser: responsive, dropdowns, drawer, keyboard', async ({ page }) => {
  await create(page, 'SaaS product');
  const folder = await exportAs(page, /HTML, CSS/);
  expect(readFileSync(join(folder, 'navigation.css'), 'utf8')).toContain('.nv-megabar');

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(await serve(folder));
  const desktop = page.locator('.nv-desktop');
  const phone = page.locator('.nv-phone');
  await expect(desktop).toBeVisible();
  await expect(phone).toBeHidden();

  const product = desktop.getByRole('button', { name: /Product/ });
  await product.click();
  await expect(product).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator(`#${await product.getAttribute('aria-controls')} .nv-mega-inner`)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(product).toHaveAttribute('aria-expanded', 'false');
  await expect(product).toBeFocused();
  await page.mouse.click(600, 600);

  await page.setViewportSize({ width: 390, height: 800 });
  await expect(desktop).toBeHidden();
  await expect(phone).toBeVisible();
  const opener = page.getByRole('button', { name: 'Open menu' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Menu' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Close menu' })).toBeFocused();
  await dialog.getByRole('button', { name: /Product/ }).click();
  await expect(dialog.getByRole('button', { name: /Back/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    expect(await serious(page), `axe ${scheme}, phone`).toEqual([]);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole('button', { name: /Product/ }).first().click();
  // The panel fades in; scanning mid-fade would measure colours that are only partly opaque.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  expect(await serious(page), 'axe with the mega menu open').toEqual([]);
});

test('the exported sidebar collapses to a rail in a real browser', async ({ page }) => {
  await create(page, 'Documentation');
  const folder = await exportAs(page, /HTML, CSS/);
  await page.goto(await serve(folder));
  const aside = page.locator('.nv-sidebar');
  await expect(aside).toBeVisible();
  const before = (await aside.boundingBox())!.width;
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect.poll(async () => (await aside.boundingBox())!.width).toBeLessThan(before / 2);
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  expect((await aside.boundingBox())!.width).toBeGreaterThan(before - 2);
});

test('history, health and templates work end to end', async ({ page }) => {
  await create(page, 'Small business site');
  await page.getByRole('tab', { name: /^Health/ }).click();
  await expect(page.getByText('What costs the most points')).toBeVisible();
  await page.getByRole('tab', { name: /^Project/ }).click();
  await page.getByLabel(/Name this version/).fill('Baseline');
  await page.getByRole('button', { name: /Save version/ }).click();
  await expect(page.getByText('Saved “Baseline”.')).toBeVisible();
  await page.getByRole('button', { name: 'Projects' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Small business site', exact: true }).click();
  await page.getByRole('tab', { name: /^Project/ }).click();
  await expect(page.getByText('Baseline', { exact: true })).toBeVisible();
  expect(await serious(page, '.inspector')).toEqual([]);
});
