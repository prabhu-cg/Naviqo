# Naviqo

**Structure. Design. Navigate.**

A browser-based tool for creating, organising, evaluating and previewing website navigation. No account, backend, AI or paid API. Projects are stored in your browser.

V1.0 is preview-only: it does not export HTML, CSS or React code.

## Features

- **Four patterns:** horizontal with dropdowns, mega menu, nested sidebar, and mobile (drawer, full screen, accordion).
- **Two editors on one model:** a Form editor and a Visual board, plus a layers panel, all updating the live preview immediately.
- **Live preview:** desktop (1120px), tablet (768px) and mobile (375px), running the real renderers. Links never navigate away.
- **Six themes** with colour, type, spacing, radius, border and shadow controls.
- **Navigation Intelligence:** rule-based pattern suggestions, side-by-side comparison, three saved variations per project.
- **Basic accessibility checks**, JSON import/export, autosave, undo/redo.
- **Light and dark app themes**, collapsible panels and shortcuts: `[` and `]` toggle the side panels, `F` full-screen canvas, `Esc` to leave. See [DESIGN.md](DESIGN.md).

## Install and run

Requires Node.js 22 or later.

```bash
npm install
npm run dev        # development server, http://localhost:5173
npm run build      # type-check and production build into dist/
npm run preview    # serve the production build
```

## Test

```bash
npm run typecheck
npm test                          # Vitest + React Testing Library
npx playwright install chromium   # once
npm run test:e2e                  # builds, then runs Playwright
```

## Deploy (free hosting)

The build is static files in `dist/`.

**Vercel:** push to a Git repository and import it at vercel.com (the Vite preset is detected), or run `npx vercel` in this folder. Check that the plan's terms fit your use; the free Hobby plan is for non-commercial projects.

**GitHub Pages:** asset paths are relative, so a project sub-path works. In the repository, set Settings → Pages → Source to "GitHub Actions" and add `.github/workflows/pages.yml`:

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
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
      - id: deploy
        uses: actions/deploy-pages@v4
```

## Architecture

```
src/
  model/        types, tree operations, drag projection, URL safety, schema + migrations, templates
  recommend/    deterministic scoring engine
  checks/       accessibility checks
  config/       Free/Pro entitlements
  theme/        design tokens and themes
  persistence/  LocalStorage and JSON transfer
  state/        the single Zustand store (history, autosave)
  renderers/    the four navigation patterns (no knowledge of the editor)
  ui/           dashboard, workspace, editors, preview, inspector
e2e/            Playwright tests
```

Data flows one way: an editor calls a store action, the action produces a new `Project`, it is saved, and every view re-renders.

### Data model

Defined in `src/model/types.ts`. A `Project` has `schemaVersion`, ID, name, description, pattern, `tree` of `NavItem`s (unlimited nesting in the type), `design`, `layout`, `variations` and timestamps. A `Variation` holds only pattern, design and layout, so saving or applying one cannot change your content.

To change the schema: bump `SCHEMA_VERSION` and add a step to `MIGRATIONS` in `src/model/schema.ts`.

### Recommendation rules

`src/recommend/engine.ts` scores each pattern from 0–1 on five dimensions, weighted: hierarchy 0.25, item count 0.20, density 0.15, responsive needs 0.25, stated priority 0.15. Mega menu is offered only with nested content; sidebar needs nesting or at least five primary items, so some structures get fewer than three suggestions. **These weights and thresholds are untested hypotheses**, to be tuned through usability testing.

### Security

- Only `http`, `https`, `mailto`, `tel`, relative paths and anchors are accepted. Unsafe values are never written to the model, and imports containing them are rejected.
- User text is rendered as text; no HTML injection or dynamic code execution.
- Imports are limited to 2 MB, 2,000 items and 20 levels, and validated before use.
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
