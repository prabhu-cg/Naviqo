import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const errors: string[] = [];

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

const preview = (page: Page) => page.getByRole('region', { name: 'Navigation preview' });
const layers = (page: Page) => page.getByRole('region', { name: 'Navigation layers' });

async function drag(page: Page, from: Locator, to: { x: number; y: number }) {
  const box = (await from.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 10, box.y + box.height / 2 + 10, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await page.mouse.up();
}

const centre = async (l: Locator) => {
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test('build, persist, export and re-import a project', async ({ page }) => {
  await create(page, 'Blank canvas');
  await page.getByRole('button', { name: 'Add menu item' }).click();
  await page.getByRole('region', { name: 'Form editor' }).getByLabel('Name').fill('Pricing');
  await expect(preview(page).getByRole('link', { name: /Pricing/ })).toBeVisible();

  await page.reload();
  await expect(preview(page).getByRole('link', { name: /Pricing/ })).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Export JSON' }).click();
  const file = await (await download).path();
  const exported = JSON.parse(readFileSync(file, 'utf8'));
  expect(exported).toMatchObject({ format: 'naviqo.project', schemaVersion: 3, app: '2.0.0' });
  expect(exported.project.schemaVersion).toBe(3);

  await page.getByRole('button', { name: 'Projects' }).click();
  await page.getByRole('button', { name: 'Backup & import' }).click();
  await page.getByRole('menuitem', { name: 'Import JSON' }).click();
  await page.getByTestId('import-input').setInputFiles(file);
  await page.getByRole('button', { name: 'Add project' }).click();
  await expect(preview(page).getByRole('link', { name: /Pricing/ })).toBeVisible();
  await page.getByRole('button', { name: 'Projects' }).click();
  await expect(page.getByRole('button', { name: /^Actions for / })).toHaveCount(2);
});

test('rejects an invalid import', async ({ page }) => {
  await page.getByRole('button', { name: 'Backup & import' }).click();
  await page.getByRole('menuitem', { name: 'Import JSON' }).click();
  await page.getByTestId('import-input').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"schemaVersion":1}') });
  await expect(page.getByRole('alert')).toContainText('Import failed');
});

test('horizontal dropdown works with the keyboard', async ({ page }) => {
  await create(page, 'Small business');
  const trigger = preview(page).getByRole('button', { name: 'Services' });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(preview(page).getByRole('link', { name: /Consulting/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('mega menu shows groups and a call to action', async ({ page }) => {
  await create(page, 'SaaS product');
  await preview(page).getByRole('button', { name: 'Product' }).click();
  await expect(preview(page).getByText('Watch the demo')).toBeVisible();
  await preview(page).getByRole('link', { name: /Analytics/ }).click();
  await expect(page.getByText(/would open \/analytics/)).toBeVisible();
  await expect(page).toHaveURL(/localhost:4173\/app\/$/);
});

test('sidebar expands and collapses', async ({ page }) => {
  await create(page, 'Documentation');
  await preview(page).getByRole('button', { name: 'Getting started' }).click();
  await preview(page).getByRole('button', { name: 'Configuration' }).click();
  await expect(preview(page).getByRole('link', { name: 'Environment' })).toBeVisible();
  await preview(page).getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(preview(page).getByRole('link', { name: 'Environment' })).toHaveCount(0);
});

test('all three mobile styles open and close', async ({ page }) => {
  await create(page, 'Online shop');
  await page.getByRole('tab', { name: 'Design' }).click();
  for (const style of ['drawer', 'fullscreen', 'accordion']) {
    await page.getByLabel('Mobile style', { exact: true }).selectOption(style);
    await preview(page).getByRole('button', { name: 'Open menu' }).click();
    await preview(page).getByRole('button', { name: 'Shop' }).click();
    await expect(preview(page).getByRole('link', { name: 'Garden' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(preview(page).getByRole('button', { name: 'Open menu' })).toBeFocused();
  }
  for (const viewport of ['Desktop', 'Tablet', 'Mobile']) {
    await page.getByRole('button', { name: viewport, exact: true }).click();
    await expect(preview(page).getByRole('button', { name: 'Open menu' })).toBeVisible();
  }
});

test('drag and drop rearranges the layers', async ({ page }) => {
  await create(page, 'Small business');
  const row = (name: string) => layers(page).getByRole('button', { name: `Drag ${name}` });
  const about = await centre(row('About'));
  await drag(page, row('Contact'), about);
  const top = preview(page).locator('.nv-row > li');
  await expect(top).toHaveText(['Home', 'Services', 'Contact', 'About', 'Journal']);

  // Dragging right nests under the item above.
  const journal = await centre(row('Journal'));
  await drag(page, row('Journal'), { x: journal.x + 40, y: journal.y });
  await expect(top).toHaveText(['Home', 'Services', 'Contact', 'About']);
});

test('drag and drop in the visual editor nests and moves between groups', async ({ page }) => {
  await create(page, 'Small business');
  await page.getByRole('button', { name: 'Visual', exact: true }).click();
  const editor = page.getByRole('region', { name: 'Visual editor' });
  const target = await centre(editor.getByRole('button', { name: 'About', exact: true }));
  await drag(page, editor.getByRole('button', { name: 'Move Support' }), target);
  await expect(layers(page).getByRole('button', { name: 'Collapse About' })).toBeVisible();
  // dnd-kit swallows clicks for ~50ms after a drop; a person cannot click that fast.
  await page.waitForTimeout(100);
  await preview(page).getByRole('button', { name: 'About submenu' }).click();
  await expect(preview(page).getByRole('link', { name: /Support/ })).toBeVisible();
});

test('generate, save and compare variations', async ({ page }) => {
  await create(page, 'SaaS product');
  await page.getByRole('tab', { name: 'Ideas' }).click();
  await page.getByRole('button', { name: 'Suggest patterns' }).click();
  await expect(page.getByRole('article')).toHaveCount(3);
  await page.getByRole('button', { name: 'Compare suggestions' }).click();
  const dialog = page.getByRole('dialog', { name: 'Compare variations' });
  await expect(dialog.getByRole('button', { name: 'Use this one' })).toHaveCount(3);
  await dialog.getByRole('button', { name: 'Use this one' }).nth(1).click();
  await expect(dialog).toHaveCount(0);
});

test('dashboard menu deletes only after confirmation', async ({ page }) => {
  await create(page, 'Blank canvas');
  await page.getByRole('button', { name: 'Projects' }).click();
  await page.getByRole('button', { name: /^Actions for / }).click();
  await page.getByRole('menuitem', { name: 'Delete project' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete project' }).click();
  await expect(page.getByText('No projects yet.')).toBeVisible();
});

test('panels collapse to rails, persist, and the canvas goes full screen', async ({ page }) => {
  await create(page, 'Small business');
  await page.keyboard.press('[');
  await expect(page.getByRole('button', { name: 'Expand layers panel' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Expand layers panel' }).click();
  await expect(layers(page)).toBeVisible();
  await page.keyboard.press('f');
  await expect(layers(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(layers(page)).toBeVisible();
});

test('dark theme applies and survives a reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('screens narrower than 1024px get the desktop-only message instead of the app', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const gate = page.getByRole('heading', { level: 1, name: 'Naviqo is built for laptops and desktops' });
  for (const [width, height] of [[390, 844], [768, 1024], [1023, 800]] as const) {
    await page.setViewportSize({ width, height });
    await expect(gate, `${width}px`).toBeVisible();
    await expect(page.getByRole('button', { name: 'New project' })).toHaveCount(0);
    // Nothing overflows sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByText('This window is 390px wide')).toBeVisible();
  await page.getByRole('button', { name: 'Copy the link' }).click();
  await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/app\/$/);
  await expect(page.getByRole('link', { name: 'Back to the website' })).toHaveAttribute('href', '/');
  // Widening the window opens the app without a reload.
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(gate).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'New project' })).toBeVisible();
  await page.setViewportSize({ width: 900, height: 800 });
  await expect(gate).toBeVisible();
});

test('app theme never recolours the previewed navigation', async ({ page }) => {
  await create(page, 'SaaS product');
  await preview(page).getByRole('button', { name: 'Product' }).click();
  const heading = preview(page).getByText('See it in action');
  const light = await heading.evaluate((el) => getComputedStyle(el).color);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  // The menu stays open while the app around it changes.
  await expect(heading).toBeVisible();
  await expect(heading).toHaveCSS('color', light);
});
