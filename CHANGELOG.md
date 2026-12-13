# Changelog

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
