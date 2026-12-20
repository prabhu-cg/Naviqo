import { createItem, defaultLayout } from './factory';
import { distributeGroups } from '../renderers/MegaMenu';
import { ICON_LIBRARY, ICONS, searchIcons } from '../renderers/icons';
import { applyPresetTo, PRESETS } from '../theme/presets';
import { resolveTokens, THEMES, tokenStyle } from '../theme/themes';
import { bigTree, chain, v1Project, withTree } from '../test/fixtures';
import { fitWithin } from '../media/image';
import { LIMITS, parseProject } from './schema';
import { resolveViewport } from './responsive';
import { projectFromTemplate } from './templates';
import { flatten } from './tree';
import { SCHEMA_VERSION } from './types';
import { isDataImage, isSafeImageUrl } from './url';

const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('V1.0 compatibility', () => {
  it('opens a schema-1 project, upgrades it and reports the upgrade', () => {
    const old = v1Project();
    const result = parseProject(old);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.migratedFrom).toBe(1);
    expect(result.warnings[0]).toMatch(/upgraded to schema 3/);
    expect(result.project.schemaVersion).toBe(SCHEMA_VERSION);
    expect(result.project.layout.mega.widths).toEqual([1, 1, 1, 1]);
    expect(result.project.layout.breakpoints).toEqual({ tablet: 1024, mobile: 640 });
    expect(result.project.layout.iconPlacement).toBe('left');
  });

  it('keeps every V1.0 field, item and URL exactly as it was', () => {
    const old = v1Project('business') as any;
    const result = parseProject(old);
    if (!result.ok) throw new Error(result.error);
    expect(result.project.tree).toEqual(old.tree);
    expect(result.project.layout.brand).toBe(old.layout.brand);
    expect(result.project.layout.megaColumns).toBe(old.layout.megaColumns);
    expect(result.project.design).toEqual(old.design);
    expect(result.project.id).toBe(old.id);
  });

  it('upgrades the layout of every saved variation too', () => {
    const old = v1Project() as any;
    old.variations = [{ id: 'v1', name: 'Old look', source: 'manual', pattern: 'mega', design: old.design, layout: { ...old.layout }, createdAt: old.createdAt }];
    const result = parseProject(old);
    expect(result.ok && result.project.variations[0].layout.mega.banner.enabled).toBe(false);
  });

  it('accepts the retired “wide” panel width', () => {
    const old = v1Project() as any;
    old.layout.megaWidth = 'wide';
    expect(parseProject(old).ok).toBe(true);
  });

  it('still refuses files from a newer version and unknown versions', () => {
    expect(parseProject({ ...v1Project(), schemaVersion: 99 })).toMatchObject({ ok: false, error: expect.stringMatching(/newer version/) });
    expect(parseProject({ ...v1Project(), schemaVersion: undefined })).toMatchObject({ ok: false });
  });
});

describe('schema v2 validation', () => {
  const base = () => projectFromTemplate('saas');

  it('accepts a complete current project', () => expect(parseProject(base())).toMatchObject({ ok: true, warnings: [] }));

  it.each([
    ['column weight', (p: any) => (p.layout.mega.widths[0] = 0)],
    ['column placement', (p: any) => (p.layout.mega.placement = { a: 9 })],
    ['breakpoint order', (p: any) => (p.layout.breakpoints = { tablet: 800, mobile: 900 })],
    ['focus style', (p: any) => (p.design.overrides.focusStyle = 'glow')],
    ['transition', (p: any) => (p.design.overrides.transitionMs = 5000)],
    ['custom colour', (p: any) => (p.design.overrides.hoverBackground = 'red')],
    ['icon placement', (p: any) => (p.layout.iconPlacement = 'middle')],
  ])('rejects a bad %s', (_name, mutate) => {
    const project = structuredClone(base()) as any;
    mutate(project);
    expect(parseProject(project).ok).toBe(false);
  });

  it('allows automatic ("") interaction colours', () => {
    const project = structuredClone(base()) as any;
    project.design.overrides = { hoverBackground: '', focusColor: '', activeColor: '', activeBackground: '' };
    expect(parseProject(project).ok).toBe(true);
  });

  it('reports every problem, with its location, up to a cap', () => {
    const project = structuredClone(base()) as any;
    project.layout.megaColumns = 7;
    project.layout.iconPlacement = 'x';
    project.design.overrides.transitionMs = -4;
    const result = parseProject(project);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
    expect(result.errors.join('\n')).toMatch(/layout\.megaColumns/);
    expect(result.errors.join('\n')).toMatch(/layout\.iconPlacement/);
  });

  it('warns about placements for items that no longer exist', () => {
    const project = structuredClone(base());
    project.layout.mega.placement = { ghost: 2 };
    const result = parseProject(project);
    expect(result.ok && result.warnings.join()).toMatch(/placement/);
  });
});

describe('images', () => {
  it('accepts uploaded raster images and http(s) or relative paths', () => {
    expect(isDataImage(PIXEL)).toBe(true);
    for (const ok of ['https://x.test/a.png', '/img/a.webp', 'img/a.jpg', '', PIXEL]) expect(isSafeImageUrl(ok)).toBe(true);
  });

  it.each([
    ['svg', 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='],
    ['html', 'data:text/html;base64,PGgxPg=='],
    ['script scheme', 'javascript:alert(1)'],
    ['non-base64', 'data:image/png,abc'],
    ['obfuscated', ' DaTa:image/svg+xml;base64,AAAA'],
    ['too large', `data:image/png;base64,${'A'.repeat(400_100)}`],
  ])('rejects %s', (_n, url) => expect(isSafeImageUrl(url)).toBe(false));

  it('stores an uploaded image through the schema', () => {
    const project = structuredClone(projectFromTemplate('saas'));
    project.tree[0].image = PIXEL;
    project.layout.mega.banner.image = PIXEL;
    expect(parseProject(project).ok).toBe(true);
    project.tree[0].image = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=';
    expect(parseProject(project).ok).toBe(false);
  });

  it('fits images inside the maximum edge without enlarging', () => {
    expect(fitWithin(2000, 1000, 720)).toEqual({ width: 720, height: 360 });
    expect(fitWithin(300, 200, 720)).toEqual({ width: 300, height: 200 });
    expect(fitWithin(1, 4000, 720).height).toBe(720);
  });
});

describe('icon library', () => {
  it('is searchable, has unique keys and keeps every V1.0 key', () => {
    const keys = ICON_LIBRARY.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length).toBeGreaterThan(100);
    for (const old of ['home', 'book', 'building', 'chart', 'help', 'clock', 'code', 'card', 'file', 'globe', 'heart', 'layers', 'mail', 'phone', 'plug', 'rocket', 'search', 'settings', 'shield', 'cart', 'star', 'tag', 'user', 'users', 'zap']) {
      expect(ICONS[old], old).toBeDefined();
    }
  });
  it('finds icons by name and by keyword', () => {
    expect(searchIcons('cart').map((i) => i.key)).toContain('cart');
    expect(searchIcons('payments').map((i) => i.key)).toContain('wallet');
    expect(searchIcons('zzzz')).toEqual([]);
    expect(searchIcons('')).toHaveLength(ICON_LIBRARY.length);
    expect(searchIcons('shop store').length).toBeGreaterThan(0);
  });
});

describe('responsive behaviour', () => {
  const bp = { tablet: 1024, mobile: 640 };
  it('resolves layouts from the breakpoints', () => {
    expect([1600, 1025, 1024, 641, 640, 320].map((w) => resolveViewport(w, bp))).toEqual(['desktop', 'desktop', 'tablet', 'tablet', 'mobile', 'mobile']);
  });
  it('honours custom breakpoints', () => {
    expect(resolveViewport(1100, { tablet: 1280, mobile: 700 })).toBe('tablet');
    expect(resolveViewport(700, { tablet: 1280, mobile: 700 })).toBe('mobile');
  });
  it('keeps the three device presets on their own layouts by default', () => {
    expect([1120, 768, 375].map((w) => resolveViewport(w, defaultLayout().breakpoints))).toEqual(['desktop', 'tablet', 'mobile']);
  });
});

describe('design tokens', () => {
  it('gives every theme every token, so old projects render fully', () => {
    for (const id of Object.keys(THEMES)) {
      const t = resolveTokens({ themeId: id as never, overrides: {} });
      for (const key of ['letterSpacing', 'lineHeight', 'itemGap', 'panelPadding', 'focusStyle', 'activeIndicator', 'transitionMs', 'easing', 'headerHeight', 'headerPosition']) {
        expect(t[key as keyof typeof t], `${id}.${key}`).toBeDefined();
      }
    }
  });

  it('turns tokens into CSS variables, deriving automatic colours from the accent', () => {
    const style = tokenStyle({ themeId: 'saas', overrides: { transitionMs: 300, focusWidth: 5, shadow: 'custom', shadowY: 3, shadowBlur: 9, shadowOpacity: 40, headerPosition: 'floating' } }) as Record<string, string>;
    expect(style['--nv-ms']).toBe('300ms');
    expect(style['--nv-focus-outline']).toMatch(/^5px solid #4f3fd1$/);
    expect(style['--nv-shadow']).toBe('0 3px 9px rgba(0,0,0,0.40)');
    expect(style['--nv-hover-bg']).toContain('#4f3fd1');
    expect(style['--nv-bar-position']).toBe('sticky');
    expect(style['--nv-bar-margin']).not.toBe('0');
  });

  it('removes the focus outline only when asked, and draws an underline instead on request', () => {
    const none = tokenStyle({ themeId: 'minimal', overrides: { focusStyle: 'none' } }) as Record<string, string>;
    const line = tokenStyle({ themeId: 'minimal', overrides: { focusStyle: 'underline', focusWidth: 4 } }) as Record<string, string>;
    expect(none['--nv-focus-outline']).toBe('none');
    expect(line['--nv-focus-outline']).toBe('none');
    expect(line['--nv-focus-shadow']).toMatch(/inset 0 -4px/);
  });
});

describe('mega menu column layout', () => {
  const groups = Array.from({ length: 5 }, (_, i) => createItem({ label: `G${i}`, children: Array.from({ length: i + 1 }, () => createItem()) }));
  const labels = (lanes: ReturnType<typeof distributeGroups>) => lanes.map((l) => l.map((g) => g.label));

  it('balances groups across columns by size when nothing is placed', () => {
    const lanes = distributeGroups(groups, 3, {});
    expect(lanes).toHaveLength(3);
    expect(lanes.flat()).toHaveLength(5);
  });
  it('honours explicit placement and keeps tree order inside a column', () => {
    const lanes = distributeGroups(groups, 3, { [groups[4].id]: 1, [groups[0].id]: 1 });
    expect(labels(lanes)[0]).toEqual(['G0', 'G4']);
  });
  it('clamps a placement to the columns being shown', () => {
    const lanes = distributeGroups(groups, 2, { [groups[0].id]: 4 });
    expect(labels(lanes)[1]).toContain('G0');
  });
  it('works for two, three and four columns', () => {
    for (const n of [2, 3, 4]) expect(distributeGroups(groups, n, {}).flat()).toHaveLength(5);
  });
});

describe('style presets', () => {
  it('cover the five required styles', () => {
    expect(PRESETS.map((p) => p.name)).toEqual(expect.arrayContaining(['Corporate', 'Minimal', 'Modern SaaS', 'E-commerce', 'Enterprise']));
  });
  it.each(PRESETS.map((p) => [p.name, p] as const))('%s changes presentation and never the hierarchy or URLs', (_n, preset) => {
    const project = projectFromTemplate('saas');
    const before = JSON.stringify(project.tree);
    const result = applyPresetTo(preset, project.layout);
    expect(JSON.stringify(project.tree)).toBe(before);
    expect(result.design.themeId).toBe(preset.themeId);
    // The result is a valid project, including everything a preset adds.
    expect(parseProject({ ...project, design: result.design, layout: result.layout }).ok).toBe(true);
  });
  it('keeps the brand and mega placement of the layout it is applied to', () => {
    const project = projectFromTemplate('saas');
    project.layout.brand = 'Keep me';
    project.layout.mega.placement = { x: 2 };
    const { layout } = applyPresetTo(PRESETS[0], project.layout);
    expect(layout.brand).toBe('Keep me');
    expect(layout.mega.placement).toEqual({ x: 2 });
  });
});

describe('large navigation hierarchies', () => {
  it('opens a project at the item limit quickly', () => {
    const tree = bigTree(20, 10, 9); // 20 + 200 + 1800 = 2020 → trim below
    const trimmed = bigTree(20, 10, 8); // 20 + 200 + 1600 = 1820
    expect(flatten(trimmed).length).toBeLessThanOrEqual(LIMITS.items);
    const started = performance.now();
    const result = parseProject(withTree(projectFromTemplate('saas'), trimmed));
    expect(result.ok).toBe(true);
    expect(performance.now() - started).toBeLessThan(1500);
    expect(flatten(tree).length).toBeGreaterThan(LIMITS.items);
    expect(parseProject(withTree(projectFromTemplate('saas'), tree))).toMatchObject({ ok: false, error: expect.stringMatching(/Too many/) });
  });
  it('opens the deepest allowed nesting and refuses one more level', () => {
    expect(parseProject(withTree(projectFromTemplate('saas'), chain(LIMITS.depth))).ok).toBe(true);
    expect(parseProject(withTree(projectFromTemplate('saas'), chain(LIMITS.depth + 1)))).toMatchObject({ ok: false, error: expect.stringMatching(/too deeply/) });
  });
});
