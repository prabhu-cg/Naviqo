# Changelog

## Unreleased

**Added**
- **Website:** a header and utility bar section, a product update article and fresh screenshots.
- **Header position:** three more choices: hide on scroll down, shrink on scroll, and transparent over a hero picture. They apply on desktop, in the preview and both code exports.
- **Property help:** info buttons with tooltips on the settings that need explaining, in the Item, Design and Mega tabs.
- **Utility bar:** an optional strip above the menu with a left and a right side, for links, a language menu and sign in. Off by default (Design tab, Utility bar). On tablets and phones, and in the sidebar pattern, its entries sit inside the menu. Included in the HTML and React exports.

**Fixed**
- A sticky or floating header now stays in view in exported pages, and a floating one keeps its inset while scrolling.

**Changed**
- Icon placement now applies to the top bar only. Icons on items inside menus, the sidebar and the compact menu are always on the left.
- In the editor's preview, following a link or clicking the page closes the open menu, as on a real site. It still stays open while you edit in the panels.
- Tablets now use the same compact menu as phones, in the preview and in exported code.
- A link inside a dropdown or mega menu no longer gets the current-page underline or pill.
- **Featured** works on links and groups at any depth in a mega menu, and **Use as group heading** works on nested links. A switch that cannot change anything is disabled and says why.

## 2.0.0 — Delivery platform (phase 1: everything that runs in the browser)

**Added**
- **Code export** (Pro, open to everyone during the Pro preview). HTML, CSS and JavaScript; React components with TypeScript; or structured JSON. Choose the saved variation, wide screens and/or phones, design tokens as CSS variables or fixed values, and embedded SVG icons or none. Files are checked before download (valid JSON and script, balanced CSS and TypeScript, unique IDs, `aria-controls` targets, safe links, labelled landmarks and buttons, no inline handlers) and delivered as a ZIP.
- **Industry templates:** corporate, editorial, portfolio and enterprise, alongside the existing five. **Your own templates:** save any project as a template, share templates as versioned JSON (`naviqo.template`).
- **Design tokens:** export and import the look of a project as `naviqo.tokens` JSON (colour, typography, spacing, border, states, motion, header, icons, breakpoints), independent of navigation content. A local library of saved design systems.
- **Version history:** named versions plus automatic snapshots when a project is closed; compare any version with the current project in words; restore (the replaced state is kept first, and restore can be undone).
- **Navigation health:** a 0–100 score from named rules in six areas (hierarchy, label clarity, links, content grouping, responsive complexity, accessibility), with the rules that cost points listed, per-rule detail, a pattern comparison table and a history of readings.
- **Project organisation:** search by name, description, tags and menu labels; tags; duplicate; archive and restore from archive.

**Changed**
- **Desktop only:** the app now opens only on windows at least 1024px wide. Narrower screens see a short explanation with a link to copy, instead of a cramped editor. The one-panel-at-a-time layout for small screens is removed. The website is unaffected and stays responsive.
- **Layers:** the action toolbar is gone; right-click an item (or press the Menu key) for Add child, Add sibling, Duplicate, Move up/down, Nest, Move out and Delete.
- **Workspace:** the save state is at the bottom of the layers panel (a failure still raises an alert in the header); the Preview only mode is removed (use the full screen button on the live preview, which now shows only the preview and its Desktop, Tablet and Mobile tabs); Export code and Export JSON are one Export menu; the right panel has a Properties title with its collapse button beside it, and its tabs, like the Checks filter, are one row that scrolls sideways.
- **Preview:** menus in the editor's preview stay open when a link is clicked or focus moves to the panels, so edits show in the open menu at once. Escape or the menu's own button closes it.
- **Dashboard:** Projects and Examples are separate views; one sticky header holds the theme toggle, New project and a single Backup & import menu.
- Schema version 3 adds `archived` and `tags` to projects. Schema 1 and 2 projects upgrade automatically (`MIGRATIONS[2]`) and are not rewritten until you save.
- The Pro list now separates features open during the preview from those that still need a server.
- `package.json` and exported files report app version 2.0.0.

**Not in this release (they need accounts, a server and billing)**
- Shareable previews, website URL analysis, optional AI, server-side Pro enforcement and collaboration. See `docs/V2.0-phase-2-plan.md`.

## 1.1.0 — Advanced Designer

**Added**
- Mega menu builder: 2, 3 or 4 columns, relative column widths, drag-and-drop or arrow-key grouping, featured links, icon-and-description layout, image cards (above, left, right, behind text), promotional banner (top or bottom), call to action, content alignment, side-area position and width, full-width or constrained panel.
- Appearance editor: letter spacing, line height, item gap, panel padding, custom shadow, hover colours, focus style/colour/width/offset, active indicator (underline, pill, tint), transition duration and easing, header height, static/sticky/floating header, tablet and mobile breakpoints, a preview width slider.
- Visual variations: five one-click styles (Corporate, Minimal, Modern SaaS, E-commerce, Enterprise). Twelve saved variations per project (was three). Styles and variations change presentation only.
- Icons and media: 128 searchable icons, icon placement (before, above, after), local image upload with resize, previews.
- Accessibility audit: labels and names, menu semantics, keyboard, focus, contrast (including hover and active states), links, nesting. Each finding has a reason, a fix and the WCAG criterion. It also renders the menu with every panel open and checks the real markup.
- JSON: versioned envelope, full error report, backup of all projects, restore as copies or replace (with restore points).

**Changed**
- Schema version 2. Version 1 files and saved projects upgrade automatically and are never rewritten until you save.
- Export files are now `{ format, schemaVersion, app, exportedAt, project }`. V1.0 bare-project files still import.
- Import size limit is 8 MB (was 2 MB) because projects can contain uploaded images.
- Advanced styling, the mega builder, media and the full audit are in the Free plan. Nothing in V1.1 needs an account, a paid service or AI.
- Links that open a new tab now say so to screen readers.
- The mobile menu button now names the menu it controls.

**Fixed**
- Dialogs close with Escape even when the focused control was replaced.
