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

## Website
The marketing site (`src/site/`) uses the same tokens at a 16px body, 1152px wide, with alternating desk and paper bands, one dark closing band (`--inverse`) and large Newsreader headlines. Its one motif is the mark's amber route joining round nodes. Imagery is real screenshots and the app's own renderers running live, never mock dashboards or stock. Sections are open layouts and ruled columns; boxes are reserved for plans and diagrams.

Layout follows the sibling product Ordo: centred two-tone hero, laptop (handset on phones) across the desk and paper grounds, ruled rows, zigzag rows, columns under heavy rules, a title-left split for questions and a centred close.

Motion is about organisation. The signature is the organiser: scrolling the four steps sorts the same pages from a pile into a hierarchy, a mega menu and a phone menu. Around it, content rises as it arrives, menus open in the pattern diagrams and the routes draw themselves. Content is visible by default and all of it is off under reduced motion.

## V1.1 patterns
- The properties panel has five tabs (Item, Design, Mega, Ideas, Checks). Long panels use ruled, collapsible sections, not nested cards.
- The mega menu builder is a wide dialog: columns are dashed lanes on the desk tint, groups are paper cards. Every drag has arrow buttons, and focus returns to the control used after a move.
- The icon picker is a dialog with a search field and a grid; the current icon is pressed.
- Import, backup and restore use the right-hand drawer with a ruled report; failures list every problem with its location.

## Rules
Tokens only in app components. No side-stripe borders, gradient text or decorative glass.

## Motion
220ms in, 180ms out, `cubic-bezier(0.2, 0, 0, 1)`; off under `prefers-reduced-motion`.
