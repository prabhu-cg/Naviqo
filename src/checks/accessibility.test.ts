import { createItem } from '../model/factory';
import { projectFromTemplate } from '../model/templates';
import type { DesignTokens, NavItem, Project } from '../model/types';
import { bigTree, withTree } from '../test/fixtures';
import { countBySeverity, groupIssues, runChecks } from './accessibility';
import { auditMarkup, accessibleName } from './markup';
import { auditRendered } from './render-audit';

const rules = (project: Project) => runChecks(project).map((i) => i.rule);
// A light theme, so tests can make colours worse without starting from a dark background.
const base = () => projectFromTemplate('business', {}) && { ...projectFromTemplate('business'), design: { themeId: 'minimal' as const, overrides: {} } };
const tokens = (project: Project, overrides: Partial<DesignTokens>): Project => ({ ...project, design: { ...project.design, overrides: { ...project.design.overrides, ...overrides } } });
const add = (project: Project, item: NavItem): Project => ({ ...project, tree: [...project.tree, item] });

describe('every finding explains itself', () => {
  it('carries a rule, category, reason and fix', () => {
    const project = tokens(add(base(), createItem({ label: '' })), { focusStyle: 'none', text: '#cccccc' });
    const issues = runChecks(project);
    expect(issues.length).toBeGreaterThan(2);
    for (const issue of issues) {
      expect(issue.rule).toBeTruthy();
      expect(issue.category).toBeTruthy();
      expect(issue.why.length).toBeGreaterThan(10);
      expect(issue.fix.length).toBeGreaterThan(5);
    }
  });
  it('groups by category with errors first', () => {
    const issues = runChecks(tokens(add(base(), createItem({ label: '' })), { focusStyle: 'none' }));
    const groups = groupIssues(issues);
    expect(groups[0][1][0].severity).toBe('error');
    expect(countBySeverity(issues).error).toBeGreaterThan(0);
  });
});

describe('model rules', () => {
  it('flags missing labels, including icon-only items', () => {
    const p = add(base(), createItem({ label: '  ', icon: 'home', url: '/x' }));
    const found = runChecks(p).find((i) => i.rule === 'missing-label')!;
    expect(found).toMatchObject({ severity: 'error', wcag: '4.1.2' });
    expect(found.detail).toMatch(/icon/);
  });
  it('flags duplicate and vague labels', () => {
    const p = add(add(base(), createItem({ label: 'About', url: '/a2' })), createItem({ label: 'Read more', url: '/r', children: [] }));
    p.tree[p.tree.length - 1].children = [createItem({ label: 'Click here', url: '/c' })];
    expect(rules(p)).toEqual(expect.arrayContaining(['duplicate-label', 'vague-label']));
  });
  it('flags menu semantics: a disclosure with nothing to open, and children that cannot be reached', () => {
    const empty = add(base(), createItem({ label: 'Empty', behaviour: 'dropdown', url: '/e' }));
    expect(rules(empty)).toContain('empty-disclosure');
    const stuck = add(base(), createItem({ label: 'Stuck', linkType: 'none', behaviour: 'link', children: [createItem({ label: 'Child', url: '/c' })] }));
    expect(rules(stuck)).toContain('static-parent');
    expect(rules(add(base(), createItem({ label: 'Nowhere', linkType: 'none' })))).toContain('dead-end');
  });
  it('flags items hidden on every device as unreachable by keyboard', () => {
    const hidden = createItem({ label: 'Hidden', url: '/h', visibility: { desktop: false, tablet: false, mobile: false } });
    expect(rules(add(base(), hidden))).toContain('unreachable');
  });
  it('flags removed, faint and thin focus styles', () => {
    expect(rules(tokens(base(), { focusStyle: 'none' }))).toContain('focus-removed');
    expect(rules(tokens(base(), { focusColor: '#fafafa' }))).toContain('focus-contrast');
    expect(rules(tokens(base(), { focusWidth: 1 }))).toContain('focus-thin');
    expect(rules(tokens(base(), { focusColor: '#000000', focusWidth: 3 }))).not.toEqual(expect.arrayContaining(['focus-removed', 'focus-contrast', 'focus-thin']));
  });
  it('flags contrast problems in text, hover and active states', () => {
    expect(rules(tokens(base(), { text: '#dddddd' }))).toContain('contrast-text');
    expect(rules(tokens(base(), { hoverBackground: '#222222', hoverText: '#333333' }))).toContain('contrast-hover');
    expect(rules(tokens(base(), { activeColor: '#fefefe' }))).toContain('contrast-active');
    expect(rules(tokens(base(), { activeIndicator: 'pill', activeBackground: '#ffff00', activeColor: '#ffffaa' }))).toContain('contrast-active');
  });
  it('reports a bad contrast ratio with the numbers needed to fix it', () => {
    const issue = runChecks(tokens(base(), { text: '#dddddd' })).find((i) => i.rule === 'contrast-text')!;
    expect(issue.detail).toMatch(/\d\.\d\d:1/);
    expect(issue.detail).toMatch(/4\.5:1/);
  });
  it('flags external link attribute problems', () => {
    const wrongType = createItem({ label: 'Partner', url: 'https://partner.example', linkType: 'internal' });
    expect(rules(add(base(), wrongType))).toContain('external-as-internal');
    const mail = createItem({ label: 'Email', url: 'mailto:a@b.co', linkType: 'external', target: 'blank' });
    expect(rules(add(base(), mail))).toContain('blank-wrong-type');
    const sameTab = createItem({ label: 'Docs site', url: 'https://docs.example', linkType: 'external', target: 'self' });
    expect(rules(add(base(), sameTab))).toContain('external-same-tab');
    const internalBlank = createItem({ label: 'Pricing', url: '/pricing', linkType: 'internal', target: 'blank' });
    expect(rules(add(base(), internalBlank))).toContain('blank-internal');
  });
  it('flags unnamed call-to-action and banner links, and slow transitions, small text and short headers', () => {
    const p = base();
    p.layout.cta = { enabled: true, title: 'x', text: '', label: '', url: '/go', image: '' };
    p.layout.mega.banner = { ...p.layout.mega.banner, enabled: true, url: '/b', label: '' };
    expect(rules(tokens(p, { transitionMs: 800, fontSize: 12, headerHeight: 40 }))).toEqual(
      expect.arrayContaining(['cta-no-name', 'banner-no-name', 'slow-transition', 'small-text', 'small-target']));
  });
  it('flags breakpoints that are very close together and an empty brand name', () => {
    const p = base();
    p.layout.breakpoints = { tablet: 700, mobile: 640 };
    p.layout.brand = ' ';
    expect(rules(p)).toEqual(expect.arrayContaining(['breakpoints-tight', 'missing-brand']));
  });
  it('is quiet about a well-formed project', () => {
    for (const id of ['business', 'saas', 'docs', 'shop']) {
      expect(runChecks(projectFromTemplate(id)).filter((i) => i.severity === 'error'), id).toEqual([]);
    }
  });
  it('audits a 1,800-item navigation in well under a second', () => {
    const p = withTree(projectFromTemplate('saas'), bigTree(20, 10, 8));
    const started = performance.now();
    runChecks(p);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});

function dom(html: string): HTMLElement {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.appendChild(host);
  return host;
}
afterEach(() => (document.body.innerHTML = ''));
const markupRules = (html: string) => auditMarkup(dom(html)).map((i) => i.rule);

describe('markup rules', () => {
  it('computes accessible names the way assistive technology does', () => {
    expect(accessibleName(dom('<button aria-label="Menu"><svg></svg></button>').firstElementChild!)).toBe('Menu');
    expect(accessibleName(dom('<a href="#"><svg aria-hidden="true"></svg>Home</a>').firstElementChild!)).toBe('Home');
    expect(accessibleName(dom('<button></button>').firstElementChild!)).toBe('');
  });
  it('flags invalid interactive nesting', () => {
    expect(markupRules('<nav aria-label="x"><a href="/a">A <button>b</button></a></nav>')).toContain('nested-interactive');
    expect(markupRules('<nav aria-label="x"><button>A <a href="/a">b</a></button></nav>')).toContain('nested-interactive');
  });
  it('flags controls with no accessible name', () => {
    expect(markupRules('<nav aria-label="x"><a href="/a"><svg></svg></a><button></button></nav>').filter((r) => r === 'no-accessible-name')).toHaveLength(2);
  });
  it('flags unlabelled landmarks and missing navigation', () => {
    expect(markupRules('<nav><a href="/a">A</a></nav>')).toContain('nav-unlabelled');
    expect(markupRules('<div><a href="/a">A</a></div>')).toContain('no-nav');
  });
  it('checks the disclosure pattern', () => {
    expect(markupRules('<nav aria-label="x"><div aria-expanded="false">m</div></nav>')).toEqual(expect.arrayContaining(['expanded-not-button', 'expanded-no-controls']));
    expect(markupRules('<nav aria-label="x"><button aria-expanded="true" aria-controls="gone">m</button></nav>')).toContain('controls-missing');
    expect(markupRules('<nav aria-label="x"><button aria-expanded="true" aria-controls="p">m</button><div id="p">p</div></nav>')).not.toContain('controls-missing');
  });
  it('flags list, role, tabindex and id mistakes', () => {
    expect(markupRules('<nav aria-label="x"><ul><div>x</div></ul></nav>')).toContain('list-children');
    expect(markupRules('<nav aria-label="x"><ul role="menubar"><li>x</li></ul></nav>')).toContain('menu-role');
    expect(markupRules('<nav aria-label="x"><a href="/a" tabindex="3">A</a></nav>')).toContain('positive-tabindex');
    expect(markupRules('<nav aria-label="x"><a id="d" href="/a">A</a><a id="d" href="/b">B</a></nav>')).toContain('duplicate-id');
  });
  it('flags new-tab links with no rel or no announcement', () => {
    const found = markupRules('<nav aria-label="x"><a href="https://e.co" target="_blank">E</a></nav>');
    expect(found).toEqual(expect.arrayContaining(['blank-no-rel', 'blank-not-announced']));
    expect(markupRules('<nav aria-label="x"><a href="https://e.co" target="_blank" rel="noopener noreferrer">E<span> (opens in a new tab)</span></a></nav>')).toEqual([]);
  });
  it('passes a correct disclosure navigation', () => {
    expect(markupRules('<nav aria-label="Primary"><ul><li><a href="/a">A</a></li><li><button aria-expanded="false" aria-controls="p">More</button></li></ul></nav>')).toEqual([]);
  });
});

describe('rendered navigation', () => {
  it.each(['business', 'saas', 'docs', 'shop'])('the %s template renders with no semantic errors, with every panel open', (id) => {
    const errors = auditRendered(projectFromTemplate(id)).filter((i) => i.severity === 'error');
    expect(errors).toEqual([]);
  });
  it('covers external links: new-tab links get rel and an announcement from the renderer', () => {
    const p = add(projectFromTemplate('business'), createItem({ label: 'Partner', url: 'https://partner.example', linkType: 'external', target: 'blank' }));
    expect(auditRendered(p).filter((i) => i.rule.startsWith('blank-'))).toEqual([]);
  });
  it('leaves no stray elements behind', () => {
    auditRendered(projectFromTemplate('saas'));
    expect(document.body.children).toHaveLength(0);
  });
});
