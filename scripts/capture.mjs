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

// Workspace: hierarchy, open mega menu, suggestions.
let page = await open(1440, 900);
await page.getByRole('button', { name: 'Preview only' }).click();
await suggest(page);
await page.getByRole('region', { name: 'Navigation preview' }).getByRole('button', { name: 'Product' }).click();
await save(page, 'workspace');
await page.getByRole('button', { name: 'Switch to dark theme' }).click();
await page.getByRole('region', { name: 'Navigation preview' }).getByRole('button', { name: 'Product' }).click();
await save(page, 'workspace-dark');
await page.getByRole('button', { name: 'Switch to light theme' }).click();
await page.close();

// The same app on a phone, for small screens.
page = await open(1440, 900);
await page.getByRole('button', { name: 'Preview only' }).click();
await page.setViewportSize({ width: 390, height: 700 });
await page.getByRole('button', { name: 'Mobile', exact: true }).click();
await page.getByRole('region', { name: 'Navigation preview' }).getByRole('button', { name: 'Open menu' }).click();
await save(page, 'workspace-phone');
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
await page.getByRole('tab', { name: 'Checks' }).click();
const divider = page.getByRole('separator', { name: 'Resize properties panel' });
for (let i = 0; i < 12; i++) await divider.press('ArrowLeft');
const panel = await page.locator('.side.right').boundingBox();
await save(page, 'checks', { ...panel, height: 640 });

// Social sharing card, drawn with the app's own fonts and tokens.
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
