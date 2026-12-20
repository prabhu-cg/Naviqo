# Naviqo

**Structure. Design. Navigate.**

A browser-based tool for creating, organising, evaluating and previewing website navigation. No account, backend, AI or paid API. Projects are stored in your browser.

This repository holds two things that share design tokens, renderers and the rule engine:

| What | Address | Source |
|---|---|---|
| Marketing website | `/` | `src/site/` |
| Application | `/app/` | `src/` (entry `app/index.html`) |

V2.0 (phase 1) adds code export, templates, design tokens, version history and a health score, all in the browser. Shareable previews, website analysis and AI are planned and need a server. See [CHANGELOG.md](CHANGELOG.md), [docs/V2.0.md](docs/V2.0.md) and [docs/V2.0-phase-2-plan.md](docs/V2.0-phase-2-plan.md).

## Features

- **Four patterns:** horizontal with dropdowns, mega menu, nested sidebar, and mobile (drawer, full screen, accordion).
- **Two editors on one model:** a Form editor and a Visual board, plus a layers panel, all updating the live preview immediately.
- **Live preview:** desktop (1120px), tablet (768px) and mobile (375px), running the real renderers. Links never navigate away.
- **Six themes** with colour, type, spacing, radius, border and shadow controls.
- **V2.0 Delivery platform (phase 1):** code export as HTML/CSS/JS, React + TypeScript or JSON (validated, downloaded as a ZIP); eight starting templates (four of them industry-specific) plus your own saved templates; design token files and saved design systems; version history with comparison and restore; an explainable navigation health score; project search, tags, duplicate and archive. Details in [docs/V2.0.md](docs/V2.0.md).
- **V1.1 Advanced Designer:** a visual mega menu builder (2–4 columns, column widths, drag-and-drop grouping, featured links, image cards, banners, calls to action); a full appearance editor (typography, colour, spacing, borders, shadows, hover/focus/active states, transitions, header height and position, custom breakpoints); five one-click visual styles and twelve saved variations per project; a searchable icon library and local image upload; an accessibility audit that explains each problem and its fix; versioned JSON import/export, whole-library backup and restore. Details in [docs/V1.1.md](docs/V1.1.md).
- **Navigation Intelligence:** rule-based pattern suggestions, side-by-side comparison, twelve saved variations per project and five one-click visual styles.
- **Accessibility audit**, JSON import/export and backup, autosave, undo/redo.
- **Light and dark app themes**, collapsible panels and shortcuts: `[` and `]` toggle the side panels, `F` full-screen canvas, `Esc` to leave. See [DESIGN.md](DESIGN.md).

## Install and run

Requires Node.js 22 or later.

```bash
npm install
npm run dev        # http://localhost:5173 (website) and /app/ (application)
npm run build      # type-check, build, then pre-render the website into dist/
npm run preview    # serve the production build
```

## Test

```bash
npm run typecheck
npm test                          # Vitest + React Testing Library
npx playwright install chromium   # once
npm run test:e2e                  # builds, then runs Playwright
```

## Configuration

Copy `.env.example` to `.env.local`, or set these in your host's build settings.

| Variable | Purpose |
|---|---|
| `SITE_URL` | Public address of the site root, including any sub-path. Needed for canonical URLs, `og:image` and `sitemap.xml`. Read from the shell environment (on Vercel the production domain is used if unset). |
| `BASE_PATH` | Sub-path the site is served from, for example `/Naviqo/`. Default `/`. |

`SITE_URL` and `BASE_PATH` are read by Node, so `.env.local` does not apply to them: export them or set them in the host.

### Contact form

The form checks the fields and then opens the visitor's own email app (`mailto:`) with the message ready, addressed to the email set in `src/site/content/site.ts` (`contactEmail`, kept in two pieces so it is not in the pre-rendered HTML; this deters simple scrapers only). Nothing is stored or sent by the site itself. To use a form service later, replace the `open` step in `src/site/components/ContactForm.tsx` with a `POST`; it must then validate, rate-limit and filter spam itself.

## Editing website content

Copy and availability live in `src/site/content/`: `features.ts` (plan, status and release of every feature), `pricing.ts`, `patterns.ts`, `faq.ts`, `articles.ts` and `site.ts` (add social links only for real profiles). Page titles and descriptions are in `src/site/meta.ts`; a new route needs an entry there and in `src/site/App.tsx`.

Motion lives in `src/site/components/motion.ts` (add `data-reveal` to animate an element in), `Organiser.tsx` and the end of `site.css`.

Product images are screenshots of the real app. After a UI change, run `npm run dev` and then `npm run capture`. The logo is `public/favicon.svg` plus the word “Naviqo”.

## Deploy (free hosting)

The build is static files in `dist/`.

**Vercel:** import the repository (the Vite preset works) and set `SITE_URL`. `vercel.json` keeps trailing slashes. Check that the plan's terms fit your use; the free Hobby plan is for non-commercial projects.

**GitHub Pages:** set Settings → Pages → Source to "GitHub Actions" and add `.github/workflows/pages.yml`:

```yaml
name: Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24 }
      - run: npm ci && npm test && npm run build
        env:
          BASE_PATH: /Naviqo/
          SITE_URL: https://prabhu-cg.github.io/Naviqo
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
      - id: deploy
        uses: actions/deploy-pages@v4
```

On a project sub-path, `robots.txt` is not at the domain root, so crawlers will not read it. Submit the sitemap in your search console, or use a custom domain.

## Testing checklist

Automated (`npm test`, `npm run test:e2e`; 379 unit and 38 end-to-end tests at V2.0): app behaviour, V1.1 features, V1.0 compatibility and migration, large hierarchies, responsive breakpoints, imports and backups; every website page pre-rendered with unique metadata and no console errors; internal links and anchors; axe scan with no serious violations in light and dark; no sideways scroll at 360px and 768px; mobile menu by keyboard; app links and templates; contact form validation and mailto link; feature availability matching the app.

By hand, before launch:

- [ ] Read every page on a real phone.
- [ ] Use the site and app with VoiceOver or NVDA.
- [ ] Check Safari and Firefox.
- [ ] Click through the contact form once and confirm the email opens.
- [ ] Check a shared link shows the title and image.

## Deployment checklist

- [ ] `SITE_URL` (and `BASE_PATH` on a sub-path) set for the build
- [ ] Legal pages completed (operator name, address, governing law) and reviewed, then the draft notice removed from `src/site/pages/legal.tsx`
- [ ] Privacy Policy names the form provider and host
- [ ] Pricing and feature statuses still true
- [ ] `npm run capture` run since the last UI change
- [ ] HTTPS enabled; `/sitemap.xml` and a missing page (404) checked

## Architecture

```
src/
  model/        types, tree operations, drag projection, URL safety, schema + migrations, templates
  recommend/    deterministic scoring engine
  checks/       accessibility audit: model rules, rendered-markup rules, off-screen render audit
  media/        local image resizing
  config/       Free/Pro entitlements
  theme/        design tokens and themes
  persistence/  LocalStorage and JSON transfer
  state/        the single Zustand store (history, autosave)
  renderers/    the four navigation patterns (no knowledge of the editor)
  ui/           dashboard, workspace, editors, preview, inspector
  site/         marketing website: content, components, pages, pre-render entry
e2e/            Playwright tests
```

Data flows one way: an editor calls a store action, the action produces a new `Project`, it is saved, and every view re-renders.

### Data model

Defined in `src/model/types.ts`. A `Project` has `schemaVersion`, ID, name, description, pattern, `tree` of `NavItem`s (unlimited nesting in the type), `design`, `layout`, `variations` and timestamps. A `Variation` holds only pattern, design and layout, so saving or applying one cannot change your content. Schema 3 (V2.0) added `archived` and `tags` (`MIGRATIONS[2]`). Schema 2 (V1.1) added `layout.mega`, `layout.iconPlacement`, `layout.breakpoints` and the extra design tokens; schema-1 files are upgraded on the way in (`MIGRATIONS[1]`).

To change the schema: bump `SCHEMA_VERSION` and add a step to `MIGRATIONS` in `src/model/schema.ts`.

### Recommendation rules

`src/recommend/engine.ts` scores each pattern from 0–1 on five dimensions, weighted: hierarchy 0.25, item count 0.20, density 0.15, responsive needs 0.25, stated priority 0.15. Mega menu is offered only with nested content; sidebar needs nesting or at least five primary items, so some structures get fewer than three suggestions. **These weights and thresholds are untested hypotheses**, to be tuned through usability testing.

### Security

- Only `http`, `https`, `mailto`, `tel`, relative paths and anchors are accepted. Unsafe values are never written to the model, and imports containing them are rejected.
- User text is rendered as text; no HTML injection or dynamic code execution.
- Imports are limited to 8 MB, 2,000 items and 20 levels, and validated in full before anything is applied. Uploaded images are re-encoded in the browser as PNG, JPEG, WebP or GIF (never SVG) and limited to about 400 KB each.
- New-tab links use `rel="noopener noreferrer"`.
- Image URLs you add are loaded from their host, which sees that request. Be aware of this when opening projects from other people.

### Free and Pro

`src/config/entitlements.ts` is the only place plan limits live. There is no payment or account system. It runs in the browser, so it is not a way to enforce paid access; Pro features will need server-side checks.

## Known limitations

- Data lives in one browser. Clearing site data deletes it; export JSON to back up.
- If the same project is open in two tabs, the last change wins.
- Undo history is not kept after a reload.
- Dropdowns open on click or keyboard, not on hover.
- Desktop and tablet previews are scaled down to fit the panel, so text looks smaller than actual size.
- The editor is designed for desktop screens. Below 1024px it shows one panel at a time, which is usable but tight on phones.
- Accessibility checks cover theme contrast, labels, links and structure only. No screen-reader testing or WCAG audit has been done.
- Browser tests run in Chromium only. Safari and Firefox are untested.
- A broken saved project is kept in storage and reported, but there is no in-app repair.

## Recommended for V1.1

1. Usability test the recommendation rules and tune weights.
2. Accessibility audit with VoiceOver and NVDA; add axe to the browser tests.
3. Firefox and WebKit in Playwright.
4. Actual-size preview toggle with zoom, and optional hover-to-open.
5. Cross-tab sync, and IndexedDB if projects grow.
6. Multi-select and copy/paste of items between projects.
7. Reorder controls directly in the Form editor.
8. Lazy-load the comparison view and unused font subsets.
