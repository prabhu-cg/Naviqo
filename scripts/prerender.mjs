/** Writes one static HTML file per route, with its own metadata, plus sitemap.xml and robots.txt. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { render, routes } from '../dist-ssr/entry-server.js';

const dist = 'dist';
const base = process.env.BASE_PATH ?? '/';
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = (process.env.SITE_URL || (vercelHost ? `https://${vercelHost}` : '')).replace(/\/$/, '');
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// SITE_URL is the address of the site root, including any sub-path.
const absolute = (path) => `${siteUrl}${path}`;

function page({ path, title, description, noindex }) {
  const meta = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Naviqo" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    noindex ? `<meta name="robots" content="noindex" />` : '',
    siteUrl && !noindex ? `<link rel="canonical" href="${absolute(path)}" />` : '',
    siteUrl && !noindex ? `<meta property="og:url" content="${absolute(path)}" />` : '',
    siteUrl ? `<meta property="og:image" content="${absolute('/og.png')}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].filter(Boolean);
  return template
    .replace(/<!--head-->[\s\S]*<!--\/head-->/, meta.join('\n    '))
    .replace('<div id="root"></div>', `<div id="root">${render(path, base)}</div>`);
}

for (const route of routes) {
  const file = route.path === '/404/' ? join(dist, '404.html') : join(dist, route.path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page(route));
}

const indexed = routes.filter((r) => !r.noindex);
if (siteUrl) {
  writeFileSync(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexed
      .map((r) => `  <url><loc>${absolute(r.path)}</loc></url>`)
      .join('\n')}\n</urlset>\n`,
  );
} else {
  console.warn('SITE_URL is not set: skipped canonical URLs, og:image and sitemap.xml. Set it before deploying.');
}
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n${siteUrl ? `Sitemap: ${absolute('/sitemap.xml')}\n` : ''}`);
rmSync('dist-ssr', { recursive: true, force: true });
console.log(`Pre-rendered ${routes.length} pages.`);
