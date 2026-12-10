# Design system: "Butter"

Naviqo uses the Butter system defined in [Vizora's DESIGN.md](https://github.com/prabhu-cg/Vizora/blob/main/DESIGN.md). Tokens live in `src/ui/tokens.css` (light and `.dark`); `src/ui/tokens.test.ts` enforces WCAG contrast and keeps literal hex out of `app.css`.

This covers the **app chrome only**. Previewed navigation is the user's design and is driven by the six themes in `src/theme/themes.ts`. App typography and colour must not leak into it.

## Character
Warm, calm and editorial. Work sits on paper; tools sit on a slightly warmer desk. One voice of amber. Flat at rest; shadows only on overlays.

## Colour
- **Desk** `--surface`: sidebar, header, layers panel, drawer bars, canvas surround. **Paper** `--background`: editors, properties, cards, forms.
- **Amber** `--primary`: a fill for what is actionable or selected, with charcoal text. Never small text.
- **Ochre** `--primary-text`: accent text, links, focus ring.
- **Selection** `--accent` (butter); **hover** `--muted` (sand).
- Light or dark only, chosen with the sun/moon button, stored as `naviqo-theme`, applied before paint. Light by default.

## Typography
Newsreader 500 for `h1`, `h2`, brand and the project name. DM Sans for everything else. Sentence case. Body 14px.

## Shape and depth
Pill buttons (40 default, 36 dense, 48 large, 28 extra small). Inputs 8px, menus 11px, cards, drawers and dialogs 20px.

## Patterns
- Right-hand drawers for create and import. Dialogs only for destructive confirmation (outline button, red text) and comparison.
- One stretched link per project card; secondary actions in a menu.
- Editors use ruled rows and lanes, not nested cards.
- Link messages appear as a toast, bottom centre.
- Side panels collapse to a rail (remembered). `[` and `]` toggle them, `F` makes the canvas full screen, `Esc` leaves it.
- Below 1024px, one panel at a time, with an amber rule on top.

## Rules
Tokens only in app components. No side-stripe borders, gradient text or decorative glass.

## Motion
220ms in, 180ms out, `cubic-bezier(0.2, 0, 0, 1)`; off under `prefers-reduced-motion`.
