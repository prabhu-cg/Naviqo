/** Checks the rendered navigation DOM for semantic problems the data model cannot show. */
import type { Issue } from './accessibility';

const INTERACTIVE = 'a[href], button, input, select, textarea, summary, [role="button"], [role="link"], [role="menuitem"], [tabindex]:not([tabindex="-1"])';

/** Text a screen reader would use for an element: aria-label, aria-labelledby, then visible text. */
export function accessibleName(el: Element): string {
  const label = el.getAttribute('aria-label')?.trim();
  if (label) return label;
  const by = el.getAttribute('aria-labelledby');
  if (by) {
    const text = by.split(/\s+/).map((id) => el.ownerDocument.getElementById(id)?.textContent ?? '').join(' ').trim();
    if (text) return text;
  }
  const clone = el.cloneNode(true) as Element;
  clone.querySelectorAll('[aria-hidden="true"], svg').forEach((n) => n.remove());
  return (clone.textContent ?? '').replace(/\s+/g, ' ').trim() || el.getAttribute('title')?.trim() || '';
}

const describe = (el: Element) => {
  const name = accessibleName(el);
  return `<${el.tagName.toLowerCase()}>${name ? ` “${name.slice(0, 40)}”` : ''}`;
};

export function auditMarkup(root: ParentNode): Issue[] {
  const issues: Issue[] = [];
  const add = (issue: Omit<Issue, 'id' | 'category'> & { category?: Issue['category'] }) =>
    issues.push({ category: 'Menu semantics', ...issue, id: `m${issues.length}` });

  const navs = Array.from(root.querySelectorAll('nav'));
  if (navs.length === 0) {
    add({
      rule: 'no-nav', severity: 'warning', title: 'No navigation landmark',
      detail: 'The rendered menu has no <nav> element.', why: 'Screen reader users jump between landmarks to find navigation.',
      fix: 'Wrap the menu in <nav aria-label="…"> when you build it.', wcag: '1.3.1',
    });
  }
  navs.forEach((nav) => {
    if (!nav.getAttribute('aria-label') && !nav.getAttribute('aria-labelledby')) {
      add({
        rule: 'nav-unlabelled', severity: 'warning', title: 'Navigation landmark has no label',
        detail: 'A <nav> without aria-label cannot be told apart from other navigation.', why: 'Pages with several navigation regions need names such as “Primary”.',
        fix: 'Add aria-label="Primary" to the <nav>.', wcag: '2.4.1',
      });
    }
  });

  // Nesting: a link or button may not contain another interactive control.
  root.querySelectorAll('a[href], button').forEach((el) => {
    const inner = el.querySelector(INTERACTIVE);
    if (inner) {
      add({
        rule: 'nested-interactive', category: 'Keyboard', severity: 'error', title: 'Interactive control inside another',
        detail: `${describe(inner)} sits inside ${describe(el)}.`,
        why: 'Nested links and buttons are invalid HTML. Keyboards and screen readers cannot reliably reach the inner control.',
        fix: 'Make them siblings, for example a link next to a separate toggle button.', wcag: '4.1.2',
      });
    }
  });

  // Names
  root.querySelectorAll('a[href], button').forEach((el) => {
    if (!accessibleName(el)) {
      add({
        rule: 'no-accessible-name', category: 'Labels and names', severity: 'error', title: 'Control has no accessible name',
        detail: `A ${el.tagName.toLowerCase()} has no text, aria-label or title.`, why: 'It is announced only as “link” or “button”.',
        fix: 'Give it visible text or an aria-label.', wcag: '4.1.2',
      });
    }
  });

  // Disclosure pattern
  root.querySelectorAll('[aria-expanded]').forEach((el) => {
    const controls = el.getAttribute('aria-controls');
    if (el.tagName !== 'BUTTON' && el.getAttribute('role') !== 'button') {
      add({
        rule: 'expanded-not-button', severity: 'error', title: 'aria-expanded on a non-button',
        detail: `${describe(el)} reports expanded/collapsed state but is not a button.`, why: 'Only buttons can be operated with Space and Enter as toggles.',
        fix: 'Use a <button> for the toggle.', wcag: '4.1.2',
      });
    }
    if (!controls) {
      add({
        rule: 'expanded-no-controls', severity: 'warning', title: 'Toggle does not name its panel',
        detail: `${describe(el)} has aria-expanded but no aria-controls.`, why: 'Assistive technology cannot jump to the panel that opens.',
        fix: 'Add aria-controls pointing at the panel’s id.', wcag: '4.1.2',
      });
    } else if (el.getAttribute('aria-expanded') === 'true' && !el.ownerDocument.getElementById(controls) && !root.querySelector(`[id="${CSS.escape(controls)}"]`)) {
      add({
        rule: 'controls-missing', severity: 'error', title: 'aria-controls points nowhere',
        detail: `${describe(el)} controls “${controls}”, which does not exist.`, why: 'The relationship is broken for assistive technology.',
        fix: 'Make the id of the panel match aria-controls.', wcag: '4.1.2',
      });
    }
  });

  // Lists and roles
  root.querySelectorAll('ul, ol').forEach((list) => {
    const bad = Array.from(list.children).find((c) => !['LI', 'SCRIPT', 'TEMPLATE'].includes(c.tagName));
    if (bad) {
      add({
        rule: 'list-children', severity: 'warning', title: 'List contains something other than list items',
        detail: `A list has a direct <${bad.tagName.toLowerCase()}> child.`, why: 'Screen readers announce the wrong number of items.', fix: 'Wrap each child in <li>.', wcag: '1.3.1',
      });
    }
  });
  root.querySelectorAll('[role="menu"], [role="menubar"]').forEach((el) => {
    add({
      rule: 'menu-role', severity: 'warning', title: 'Application menu role used for site navigation',
      detail: `${describe(el)} uses role="${el.getAttribute('role')}".`,
      why: 'ARIA menu roles are for application menus. Site navigation should be a list of links so screen readers keep browse mode.',
      fix: 'Remove the role and use <nav><ul><li><a> with disclosure buttons.', wcag: '4.1.2',
    });
  });
  root.querySelectorAll('[tabindex]').forEach((el) => {
    if (Number(el.getAttribute('tabindex')) > 0) {
      add({
        rule: 'positive-tabindex', category: 'Keyboard', severity: 'warning', title: 'Positive tabindex',
        detail: `${describe(el)} has tabindex="${el.getAttribute('tabindex')}".`, why: 'It overrides the natural tab order and confuses keyboard users.', fix: 'Remove it, or use tabindex="0".', wcag: '2.4.3',
      });
    }
  });

  // External links
  root.querySelectorAll('a[target="_blank"]').forEach((a) => {
    const rel = (a.getAttribute('rel') ?? '').toLowerCase().split(/\s+/);
    if (!rel.includes('noopener')) {
      add({
        rule: 'blank-no-rel', category: 'Links', severity: 'error', title: 'New-tab link without rel="noopener"',
        detail: `${describe(a)} opens a new tab without rel="noopener noreferrer".`, why: 'The opened page can control this page through window.opener.',
        fix: 'Add rel="noopener noreferrer".',
      });
    }
    if (!/new tab|new window/i.test(accessibleName(a))) {
      add({
        rule: 'blank-not-announced', category: 'Links', severity: 'warning', title: 'New-tab link is not announced',
        detail: `${describe(a)} opens a new tab but nothing says so.`, why: 'Screen reader users are surprised by the context change.',
        fix: 'Add a visually hidden “(opens in a new tab)”.', wcag: '3.2.5',
      });
    }
  });

  const ids = new Map<string, number>();
  root.querySelectorAll('[id]').forEach((el) => ids.set(el.id, (ids.get(el.id) ?? 0) + 1));
  ids.forEach((n, id) => {
    if (n > 1) {
      add({
        rule: 'duplicate-id', severity: 'error', title: `Duplicate id “${id}”`, detail: `${n} elements share it.`,
        why: 'Labels and aria-controls resolve to the wrong element.', fix: 'Make every id unique.', wcag: '4.1.1',
      });
    }
  });
  return issues;
}
