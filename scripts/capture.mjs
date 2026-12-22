/**
 * Screenshots the real application for the website. Re-run after UI changes:
 *   npm run dev   (in one terminal)
 *   npm run capture
 */
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const APP = process.env.APP_URL ?? 'http://localhost:5173/app/';
const sizes = {};
const browser = await chromium.launch();

async function open(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await page.goto(`${APP}?template=saas`);
  await page.getByRole('button', { name: 'Create project' }).click();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** Re-encode as WebP at 1.5x using the browser's own encoder, and record the CSS size. */
async function save(page, name, clip) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(300);
  const box = clip ?? { x: 0, y: 0, ...page.viewportSize() };
  const png = (await page.screenshot({ clip: box })).toString('base64');
  const [width, height] = [Math.round(box.width), Math.round(box.height)];
  const data = await page.evaluate(
    async ({ png, w, h }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: w * 1.5, height: h * 1.5 });
      const context = canvas.getContext('2d');
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/webp', 0.86).split(',')[1];
    },
    { png, w: width, h: height },
  );
  writeFileSync(`public/media/${name}.webp`, Buffer.from(data, 'base64'));
  sizes[name] = { width, height };
}

async function suggest(page) {
  await page.getByRole('tab', { name: 'Ideas' }).click();
  await page.getByLabel('Most important').selectOption('discovery');
  await page.getByRole('button', { name: 'Suggest patterns' }).click();
}

/** Give the live preview more room by shrinking the editor above it. */
async function roomForPreview(page, presses = 10) {
  const divider = page.getByRole('separator', { name: 'Resize editor' });
  await divider.focus();
  for (let i = 0; i < presses; i++) await divider.press('ArrowUp');
}

const preview = (page) => page.getByRole('region', { name: 'Navigation preview' });

// Workspace: hierarchy, open mega menu, suggestions.
let page = await open(1440, 900);
await roomForPreview(page);
await suggest(page);
// Bring the suggestions to the top of the properties panel instead of leaving them half scrolled.
await page.getByRole('heading', { name: 'Navigation Intelligence' }).evaluate((el) => el.scrollIntoView({ block: 'start' }));
await preview(page).getByRole('button', { name: 'Product' }).click();
await save(page, 'workspace');
await page.getByRole('button', { name: 'Switch to dark theme' }).click();
await save(page, 'workspace-dark');
await page.getByRole('button', { name: 'Switch to light theme' }).click();

// The app is desktop-only, so the phone picture is the live preview set to Mobile, with its menu open.
await page.getByRole('button', { name: 'Mobile', exact: true }).click();
await preview(page).getByRole('button', { name: 'Open menu' }).click();
await save(page, 'workspace-phone', await preview(page).boundingBox());
await page.close();

// The two editors, cropped to the editing surface.
page = await open(1378, 1400);
const editor = page.locator('.editor');
await save(page, 'form-editor', await editor.boundingBox());
await page.getByRole('button', { name: 'Visual', exact: true }).click();
await save(page, 'visual-editor', await editor.boundingBox());
await page.close();

// Comparison, with a menu open in each candidate.
page = await open(1400, 900);
await suggest(page);
await page.getByRole('button', { name: 'Compare suggestions' }).click();
const dialog = page.getByRole('dialog', { name: 'Compare variations' });
for (const article of await dialog.locator('article').all()) {
  const trigger = article.getByRole('button', { name: /^(Product|Open menu)$/ }).first();
  if (await trigger.count()) await trigger.dispatchEvent('click');
}
await save(page, 'compare', await dialog.boundingBox());
await page.close();

// Checks, with two deliberate mistakes to find.
page = await open(1440, 900);
await page.getByRole('button', { name: 'Add menu item' }).click();
await page.getByRole('region', { name: 'Form editor' }).locator('input[value="New item"]').fill('');
await page.getByRole('button', { name: 'Add menu item' }).click();
await page.getByRole('region', { name: 'Form editor' }).locator('input[value="New item"]').fill('Pricing');
const divider = page.getByRole('separator', { name: 'Resize properties panel' });
for (let i = 0; i < 12; i++) await divider.press('ArrowLeft');
await page.getByRole('tab', { name: 'Checks' }).click();
const properties = page.getByRole('region', { name: 'Properties' });
await save(page, 'checks', { ...(await properties.boundingBox()), height: 640 });

// The health score, with the rules that cost the most points.
await page.getByRole('tab', { name: 'Health' }).click();
await save(page, 'health', { ...(await properties.boundingBox()), height: 690 });

// Version history: a saved version, a change, and the comparison in words.
await page.getByRole('tab', { name: 'Project' }).click();
await page.getByText('Details', { exact: true }).click();
await page.getByLabel(/Name this version/).fill('Before the pricing change');
await page.getByRole('button', { name: /Save version/ }).click();
await page.getByRole('region', { name: 'Form editor' }).locator('input[value="Pricing"]').first().fill('Plans and pricing');
await page.getByRole('button', { name: /Compare Before the pricing change/ }).click();
await save(page, 'history', { ...(await properties.boundingBox()), height: 700 });
await page.close();

// Code export: the dialog with generated React.
page = await open(1440, 900);
await page.getByRole('button', { name: 'Export', exact: true }).click();
await page.getByRole('menuitem', { name: 'Export code' }).click();
const exporter = page.getByRole('dialog', { name: 'Export code' });
await exporter.getByRole('radio', { name: /React components/ }).check();
await exporter.getByText(/Checked:/).waitFor();
await exporter.getByRole('button', { name: 'src/navigation/Navigation.tsx' }).click();
await page.waitForTimeout(500);
await save(page, 'export', await exporter.boundingBox());
await page.close();

// Templates, including the industry ones and your own.
page = await open(1440, 900);
await page.keyboard.press('Escape');
await page.getByRole('button', { name: 'Projects' }).click();
await page.getByRole('button', { name: 'New project' }).click();
const drawer = page.getByRole('dialog', { name: 'New project' });
await drawer.getByRole('radio', { name: /Enterprise software/ }).check();
await drawer.locator('.drawer-body').evaluate((el) => { el.scrollTop = 150; });
await page.waitForTimeout(500);
await save(page, 'templates', await drawer.boundingBox());
await page.close();

// The mega menu builder.
page = await open(1440, 900);
await page.getByRole('tab', { name: 'Mega' }).click();
await page.getByRole('button', { name: /Arrange columns/ }).click();
const builder = page.getByRole('dialog', { name: 'Mega menu builder' });
await page.waitForTimeout(500);
await save(page, 'builder', await builder.boundingBox());
await page.close();

// The header over a hero picture, with the utility bar, in the full screen preview.
page = await open(1440, 900);
await page.getByRole('tab', { name: 'Design' }).click();
await page.locator('summary', { hasText: 'Utility bar' }).click();
await page.getByRole('checkbox', { name: 'Show utility bar' }).check();
await page.locator('summary', { hasText: /^Header$/ }).click();
await page.getByLabel('Position', { exact: true }).selectOption('transparent');
await page.getByRole('button', { name: 'Full screen preview' }).click();
await page.waitForTimeout(500);
const framed = await preview(page).boundingBox();
await save(page, 'header', { ...framed, height: Math.min(framed.height, 460) });
await page.close();

// Social sharing card, drawn with the app's own fonts and tokens.
page = await open(1440, 900);
await page.setViewportSize({ width: 1200, height: 630 });
await page.goto(APP);
await page.evaluate(() => {
  document.documentElement.classList.remove('dark');
  document.body.innerHTML = `
    <div style="width:1200px;height:630px;padding:90px;background:var(--surface);display:flex;flex-direction:column;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:18px;font:500 48px var(--font-display);color:var(--foreground)">
        <img src="/favicon.svg" width="76" height="76" alt=""> Naviqo
      </div>
      <div style="font:500 92px/1.05 var(--font-display);letter-spacing:-0.035em;color:var(--foreground)">Structure.<br>Design. Navigate.</div>
      <div style="font:500 30px var(--font-sans);color:var(--body)">Visual website navigation design. Free to start.</div>
    </div>`;
});
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
writeFileSync('public/og.png', await page.screenshot({ scale: 'css' }));

writeFileSync('src/site/content/shots.json', `${JSON.stringify(sizes, null, 2)}\n`);
await browser.close();
console.log(sizes);
