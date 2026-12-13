/**
 * Accessibility and content audit. Rules read the project model; `auditMarkup` (markup.ts) reads the rendered DOM.
 * Automated checks catch only some problems and do not replace keyboard and screen reader testing.
 */
import { contrastRatio, resolveTokens } from '../theme/themes';
import { flatten, maxDepth } from '../model/tree';
import type { NavItem, Project } from '../model/types';
import { checkUrl, schemeOf } from '../model/url';

export type Severity = 'error' | 'warning' | 'info';
export type Category = 'Labels and names' | 'Menu semantics' | 'Keyboard' | 'Focus and states' | 'Contrast' | 'Links' | 'Structure';

export interface Issue {
  id: string;
  /** Stable rule name, used by tests and for grouping. */
  rule: string;
  category: Category;
  severity: Severity;
  title: string;
  /** What was found. */
  detail: string;
  /** Why it matters to people using the navigation. */
  why: string;
  /** What to change. */
  fix: string;
  /** Related WCAG 2.2 success criterion, when there is one. */
  wcag?: string;
  itemId?: string;
}

type Draft = Omit<Issue, 'id'>;

export function runChecks(project: Project): Issue[] {
  const issues: Issue[] = [];
  const add = (issue: Draft) => issues.push({ ...issue, id: `${issues.length}` });
  const t = resolveTokens(project.design);

  const contrast = (name: string, fg: string, bg: string, minimum: number, rule: string, fix: string, wcag: string) => {
    const ratio = contrastRatio(fg, bg);
    if (ratio < minimum) {
      add({
        rule, category: 'Contrast', severity: 'error', title: `Low contrast: ${name}`,
        detail: `${ratio.toFixed(2)}:1 (${fg} on ${bg}). At least ${minimum}:1 is needed.`,
        why: 'People with low vision, or anyone in bright light, cannot read text or see controls that blend into their background.',
        fix, wcag,
      });
    }
  };
  const text = 'Darken the text colour or lighten the background in Design → Colour.';
  contrast('text on background', t.text, t.background, 4.5, 'contrast-text', text, '1.4.3');
  contrast('text on menu panels', t.text, t.panelBackground, 4.5, 'contrast-text', text, '1.4.3');
  contrast('accent on background', t.accent, t.background, 3, 'contrast-accent', 'Choose a darker accent; it marks the current page and icons.', '1.4.11');
  contrast('accent on menu panels', t.accent, t.panelBackground, 3, 'contrast-accent', 'Choose a darker accent; it marks the current page and icons.', '1.4.11');

  // Interaction states
  const hoverBg = t.hoverBackground;
  if (hoverBg) contrast('hover text on hover background', t.hoverText || t.text, hoverBg, 4.5, 'contrast-hover', 'Change the hover background or hover text colour so the label stays readable while hovered.', '1.4.3');
  const active = t.activeColor || t.accent;
  const activeBg = t.activeBackground || t.background;
  contrast('current page marker', active, activeBg, 3, 'contrast-active', 'Pick an active colour that stands out from the background.', '1.4.11');
  if (t.activeBackground) contrast('active text on active background', active, t.activeBackground, 4.5, 'contrast-active', 'Pick an active colour that stands out from its background.', '1.4.3');

  if (t.focusStyle === 'none') {
    add({
      rule: 'focus-removed', category: 'Focus and states', severity: 'error', title: 'Keyboard focus is invisible',
      detail: 'The focus style is set to “none”, so keyboard users cannot see which item is selected.',
      why: 'People who cannot use a mouse rely on the focus indicator to know where they are.',
      fix: 'Set Design → Focus style to “Ring” or “Underline”.', wcag: '2.4.7',
    });
  } else {
    const focus = t.focusColor || t.accent;
    for (const [name, bg] of [['page', t.background], ['menu panel', t.panelBackground]] as const) {
      if (contrastRatio(focus, bg) < 3) {
        add({
          rule: 'focus-contrast', category: 'Focus and states', severity: 'error', title: `Focus indicator is faint on the ${name}`,
          detail: `${contrastRatio(focus, bg).toFixed(2)}:1 against ${bg}. At least 3:1 is needed.`,
          why: 'A focus ring that blends into the background is as good as no ring.',
          fix: 'Choose a stronger focus colour in Design → Focus style.', wcag: '2.4.11',
        });
        break;
      }
    }
    if (t.focusWidth < 2) {
      add({
        rule: 'focus-thin', category: 'Focus and states', severity: 'warning', title: 'Focus indicator is thin',
        detail: `${t.focusWidth}px. 2px or more is easier to see.`,
        why: 'Hairline indicators are easy to miss, especially on high-resolution screens.',
        fix: 'Increase the focus width to at least 2px.', wcag: '2.4.13',
      });
    }
  }
  if (t.transitionMs > 400) {
    add({
      rule: 'slow-transition', category: 'Focus and states', severity: 'info', title: 'Slow transitions',
      detail: `${t.transitionMs}ms. Menus feel sluggish above about 300ms.`,
      why: 'Long animations delay access to links and can bother people sensitive to motion. Naviqo turns animation off when the visitor asks for reduced motion.',
      fix: 'Keep transitions between 100 and 250ms.',
    });
  }
  if (t.fontSize < 14) {
    add({
      rule: 'small-text', category: 'Contrast', severity: 'warning', title: 'Small text',
      detail: `${t.fontSize}px can be hard to read.`, why: 'Small type is hard to read for many people, particularly on phones.',
      fix: 'Use 14px or more.', wcag: '1.4.4',
    });
  }
  if (t.headerHeight < 44) {
    add({
      rule: 'small-target', category: 'Keyboard', severity: 'warning', title: 'Header may be too short for touch',
      detail: `${t.headerHeight}px header. Menu buttons need at least 44px of height to be easy to tap.`,
      why: 'Small touch targets are hard to hit for people with limited dexterity.', fix: 'Raise the header height to 48px or more.', wcag: '2.5.8',
    });
  }

  if (project.layout.breakpoints.tablet - project.layout.breakpoints.mobile < 120) {
    add({
      rule: 'breakpoints-tight', category: 'Structure', severity: 'info', title: 'Breakpoints are close together',
      detail: `Tablet layout covers only ${project.layout.breakpoints.tablet - project.layout.breakpoints.mobile}px.`,
      why: 'A very narrow tablet range means most devices jump straight between desktop and phone layouts.',
      fix: 'Widen the gap between the tablet and mobile breakpoints.',
    });
  }

  if (project.tree.length > 7) {
    add({
      rule: 'many-items', category: 'Structure', severity: 'info', title: 'Many primary items',
      detail: `${project.tree.length} top-level items.`, why: 'Long menus are harder to scan and tab through.', fix: 'Group related items to 7 or fewer.',
    });
  }
  if (maxDepth(project.tree) > 3) {
    add({
      rule: 'deep-hierarchy', category: 'Keyboard', severity: 'info', title: 'Deep hierarchy',
      detail: 'More than three levels.', why: 'Deeply nested menus are hard to explore with a keyboard or on a phone.', fix: 'Flatten the structure or move deep pages into a landing page.',
    });
  }
  if (!project.layout.brand.trim()) {
    add({
      rule: 'missing-brand', category: 'Labels and names', severity: 'warning', title: 'No brand name',
      detail: 'The brand label above the navigation is empty.', why: 'Screen reader users hear the brand first to know which site they are on.',
      fix: 'Set a brand name in Design → Layout.', wcag: '2.4.1',
    });
  }

  const { cta } = project.layout;
  if (cta.enabled && cta.title.trim() === '' && cta.label.trim() === '' && cta.text.trim() === '' && !cta.image) {
    add({
      rule: 'empty-cta', category: 'Labels and names', severity: 'warning', title: 'Call to action is on but empty',
      detail: 'No heading, text, button or image.', why: 'Nothing is shown, so the setting does nothing.', fix: 'Add a heading and button label, or turn the call to action off.',
    });
  }
  if (cta.enabled && cta.url && !cta.label.trim()) {
    add({
      rule: 'cta-no-name', category: 'Labels and names', severity: 'error', title: 'Call to action link has no name',
      detail: 'It has a destination but no button label, so no link is rendered.', why: 'Without a label there is nothing to activate.', fix: 'Add a button label.', wcag: '2.4.4',
    });
  }
  const banner = project.layout.mega.banner;
  if (banner.enabled && banner.url && !banner.label.trim()) {
    add({
      rule: 'banner-no-name', category: 'Labels and names', severity: 'error', title: 'Banner link has no name',
      detail: 'It has a destination but no button label.', why: 'Without a label there is nothing to activate.', fix: 'Add a button label to the banner.', wcag: '2.4.4',
    });
  }

  const entries = flatten(project.tree);
  const siblingLabels = new Set<string>();
  const urlLabels = new Map<string, string>();
  for (const { item, parentId, depth } of entries) {
    const name = item.label.trim();
    const title = name || 'Unnamed item';
    const at = { itemId: item.id };
    const isContainer = item.children.length > 0 || item.isGroupHeading;

    if (!name) {
      add({
        rule: 'missing-label', category: 'Labels and names', severity: 'error', title: 'Missing label',
        detail: item.icon ? 'Only an icon is set, and icons are hidden from screen readers.' : 'This item has no text.',
        why: 'Screen readers announce a link or button by its text. Without it, people hear “link” or “button” and nothing else.',
        fix: 'Type a short label in Item → Label.', wcag: '4.1.2', ...at,
      });
    } else {
      const key = `${parentId}|${name.toLowerCase()}`;
      if (siblingLabels.has(key)) {
        add({
          rule: 'duplicate-label', category: 'Labels and names', severity: 'warning', title: `Duplicate label “${name}”`,
          detail: 'Two siblings share a name.', why: 'Screen reader users scanning a list of links cannot tell them apart.',
          fix: 'Rename one so each label says where it goes.', wcag: '2.4.6', ...at,
        });
      }
      siblingLabels.add(key);
      if (/^(click here|here|read more|more|link|learn more)$/i.test(name) && depth > 0) {
        add({
          rule: 'vague-label', category: 'Labels and names', severity: 'warning', title: `Vague label “${name}”`,
          detail: 'The text does not say where the link goes.', why: 'Links are often read out of context as a list.', fix: 'Describe the destination, for example “Pricing plans”.', wcag: '2.4.4', ...at,
        });
      }
    }

    // Menu semantics
    if (item.behaviour !== 'link' && item.children.length === 0) {
      add({
        rule: 'empty-disclosure', category: 'Menu semantics', severity: 'warning', title: `${title}: opens nothing`,
        detail: `Set to “${item.behaviour === 'dropdown' ? 'Opens a dropdown' : 'Expands in place'}” but it has no children.`,
        why: 'It would be announced as an expandable control that expands to nothing.', fix: 'Add child items, or set Behaviour to “Normal link”.', wcag: '4.1.2', ...at,
      });
    }
    if (item.children.length > 0 && item.linkType === 'none' && item.behaviour === 'link') {
      add({
        rule: 'static-parent', category: 'Menu semantics', severity: 'warning', title: `${title}: has children but cannot be opened`,
        detail: 'It has no destination and its behaviour is “Normal link”, so its children are unreachable.',
        why: 'Keyboard users cannot open a submenu from an item that is not a button or link.', fix: 'Set Behaviour to “Opens a dropdown”, or give it a destination.', wcag: '4.1.2', ...at,
      });
    }
    if (!isContainer && item.linkType === 'none') {
      add({
        rule: 'dead-end', category: 'Menu semantics', severity: 'warning', title: `${title}: goes nowhere`,
        detail: 'No destination and no child items.', why: 'It is plain text inside a list of links, which is confusing to navigate.', fix: 'Add a destination, or remove it.', ...at,
      });
    }
    if (item.isGroupHeading && item.children.length === 0) {
      add({
        rule: 'empty-group', category: 'Menu semantics', severity: 'info', title: `${title}: empty group heading`,
        detail: 'A group heading with no items under it.', why: 'It announces a group that has nothing in it.', fix: 'Add items to the group or turn off “Use as group heading”.', ...at,
      });
    }
    if (!item.visibility.desktop && !item.visibility.tablet && !item.visibility.mobile) {
      add({
        rule: 'unreachable', category: 'Keyboard', severity: 'warning', title: `${title}: hidden on every device`,
        detail: 'It is switched off for desktop, tablet and mobile.', why: 'Nobody can reach it by any means.', fix: 'Turn it on for at least one device, or delete it.', ...at,
      });
    }

    // Links
    const url = checkUrl(item.url, item.linkType);
    const isTriggerOnly = isContainer && item.behaviour !== 'link';
    if (url.level === 'error' || url.level === 'warning') {
      add({
        rule: 'bad-link', category: 'Links', severity: url.level, title: `${title}: check the link`, detail: url.message,
        why: 'Broken or unsafe destinations strand people.', fix: 'Correct the URL in Item → Destination URL.', ...at,
      });
    } else if (url.level === 'placeholder' && !isTriggerOnly && !item.isGroupHeading) {
      add({
        rule: 'placeholder-link', category: 'Links', severity: 'info', title: `${title}: placeholder link`, detail: url.message,
        why: 'A link to “#” scrolls to the top instead of going anywhere.', fix: 'Set a real destination before launch.', ...at,
      });
    }
    const scheme = schemeOf(item.url);
    const external = item.linkType === 'external' || scheme === 'http' || scheme === 'https';
    if (item.linkType !== 'none' && item.target === 'blank') {
      if (scheme === 'mailto' || scheme === 'tel' || item.linkType === 'anchor') {
        add({
          rule: 'blank-wrong-type', category: 'Links', severity: 'warning', title: `${title}: opens a new tab for a ${scheme ?? 'same-page'} link`,
          detail: `“Opens in” is set to a new tab for a ${scheme ? `${scheme}:` : 'same-page'} link.`,
          why: 'It leaves an empty blank tab behind and surprises people.', fix: 'Set “Opens in” to Same tab.', wcag: '3.2.5', ...at,
        });
      } else if (!external && item.linkType === 'internal') {
        add({
          rule: 'blank-internal', category: 'Links', severity: 'info', title: `${title}: internal page opens in a new tab`,
          detail: 'Pages on your own site normally open in the same tab.', why: 'Unexpected new tabs make it harder to use the back button.', fix: 'Use Same tab unless there is a reason not to.', wcag: '3.2.5', ...at,
        });
      }
    }
    if (item.linkType === 'internal' && (scheme === 'http' || scheme === 'https')) {
      add({
        rule: 'external-as-internal', category: 'Links', severity: 'warning', title: `${title}: external address typed as an internal link`,
        detail: 'The URL points to another site but the link type is “Internal page”.', why: 'External links should be labelled as such and open safely.',
        fix: 'Change Link type to “External site”.', ...at,
      });
    }
    if (item.linkType === 'external' && item.target === 'self' && scheme !== 'mailto' && scheme !== 'tel') {
      add({
        rule: 'external-same-tab', category: 'Links', severity: 'info', title: `${title}: external site opens in this tab`,
        detail: 'Visitors leave your site without warning.', why: 'It is a choice, not an error, but it removes your site from the visitor’s tab.',
        fix: 'Consider “New tab”. Naviqo adds rel="noopener noreferrer" and a hidden “opens in a new tab” note automatically.', ...at,
      });
    }
    if (item.linkType !== 'none' && item.url.trim() && !isTriggerOnly) {
      const key = item.url.trim().toLowerCase();
      const prior = urlLabels.get(key);
      if (prior && prior !== name.toLowerCase() && key !== '#') {
        add({
          rule: 'same-url-different-label', category: 'Links', severity: 'info', title: `${title}: same destination as “${prior}”`,
          detail: `Both go to ${item.url.trim()}.`, why: 'Links with the same destination should have the same name.', fix: 'Use one label, or point them at different pages.', wcag: '3.2.4', ...at,
        });
      }
      urlLabels.set(key, name.toLowerCase());
    }
    if (item.image && item.featured && !name) {
      add({
        rule: 'image-link-no-name', category: 'Labels and names', severity: 'error', title: 'Featured image card has no text',
        detail: 'The card relies on its image alone.', why: 'The image is decorative to screen readers, so the link has no name.', fix: 'Add a label to the item.', wcag: '1.1.1', ...at,
      });
    }
  }
  return issues;
}

export const SEVERITY_ORDER: Record<Severity, number> = { error: 0, warning: 1, info: 2 };

/** Items grouped by category, errors first. */
export function groupIssues(issues: Issue[]): [Category, Issue[]][] {
  const by = new Map<Category, Issue[]>();
  for (const issue of issues) by.set(issue.category, [...(by.get(issue.category) ?? []), issue]);
  return [...by.entries()]
    .map(([category, list]) => [category, [...list].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])] as [Category, Issue[]])
    .sort((a, b) => SEVERITY_ORDER[a[1][0].severity] - SEVERITY_ORDER[b[1][0].severity]);
}

export const countBySeverity = (issues: Issue[]) => ({
  error: issues.filter((i) => i.severity === 'error').length,
  warning: issues.filter((i) => i.severity === 'warning').length,
  info: issues.filter((i) => i.severity === 'info').length,
});

export type { NavItem };
