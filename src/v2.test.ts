import { createItem } from './model/factory';
import { parseProject } from './model/schema';
import { projectFromTemplate, TEMPLATES } from './model/templates';
import { searchProjects, visibleProjects } from './model/search';
import { SCHEMA_VERSION, type Project } from './model/types';
import { v1Project } from './test/fixtures';
import { loadTemplates, parseTemplate, inspectTemplateFile, projectFromCustomTemplate, saveTemplates, serialiseTemplates, templateFromProject, deleteTemplate } from './templates/custom';
import { applyTokens, loadDesignSystems, parseTokens, saveDesignSystem, serialiseTokens, tokenFileFor } from './design/tokens';
import { diffProjects, diffSummary } from './history/diff';
import { autoSnapshot, clearVersions, listVersions, MAX_VERSIONS, restoreVersion, saveVersion } from './history/versions';
import { computeHealth, loadHealthHistory, recordHealth } from './intelligence/health';
import { hasFeature, isProPreview, variationLimit, FREE_VARIATION_LIMIT, PRO_PREVIEW, FEATURES } from './config/entitlements';
import { flatten } from './model/tree';

beforeEach(() => localStorage.clear());

describe('migration to schema 3', () => {
  it('opens V1.0 (schema 1) and V1.1 (schema 2) projects and adds the new fields', () => {
    const one = parseProject(v1Project('business'));
    expect(one.ok && one.project.schemaVersion).toBe(SCHEMA_VERSION);
    expect(one.ok && one.project.archived).toBe(false);
    expect(one.ok && one.project.tags).toEqual([]);
    const v11 = { ...projectFromTemplate('saas'), schemaVersion: 2 } as Record<string, unknown>;
    delete v11.archived;
    delete v11.tags;
    const two = parseProject(v11);
    expect(two.ok && two.migratedFrom).toBe(2);
    expect(two.ok && two.project.tree.length).toBe(projectFromTemplate('saas').tree.length);
  });

  it('refuses projects from a newer schema and malformed tags', () => {
    expect(parseProject({ ...projectFromTemplate('saas'), schemaVersion: SCHEMA_VERSION + 1 }).ok).toBe(false);
    expect(parseProject({ ...projectFromTemplate('saas'), tags: [''] }).ok).toBe(false);
  });
});

describe('industry templates', () => {
  it('every template builds a valid project', () => {
    for (const t of TEMPLATES) {
      const project = projectFromTemplate(t.id);
      expect(parseProject(JSON.parse(JSON.stringify(project))).ok, t.id).toBe(true);
    }
    expect(TEMPLATES.filter((t) => t.tier === 'advanced').map((t) => t.id)).toEqual(['corporate', 'editorial', 'portfolio', 'enterprise']);
  });
});

describe('custom templates', () => {
  const source = (): Project => projectFromTemplate('saas');

  it('saves, lists and creates independent, editable projects', () => {
    const template = templateFromProject(source(), '  My SaaS  ', 'Reusable');
    expect(saveTemplates([template])).toBe(true);
    const { templates } = loadTemplates();
    expect(templates).toHaveLength(1);
    const a = projectFromCustomTemplate(templates[0]);
    const b = projectFromCustomTemplate(templates[0], { name: 'Other' });
    expect(a.name).toBe('My SaaS');
    expect(b.name).toBe('Other');
    expect(a.id).not.toBe(b.id);
    a.tree[0].label = 'Changed';
    expect(b.tree[0].label).not.toBe('Changed');
    expect(templates[0].tree[0].label).not.toBe('Changed');
    expect(parseProject(JSON.parse(JSON.stringify(a))).ok).toBe(true);
  });

  it('round-trips through versioned JSON and rejects bad files', () => {
    const t = templateFromProject(source(), 'Round trip');
    const imported = inspectTemplateFile(serialiseTemplates([t]));
    expect(imported.fileError).toBeUndefined();
    expect(imported.templates[0].tree).toEqual(t.tree);
    expect(inspectTemplateFile('nope').fileError).toMatch(/not valid JSON/);
    expect(inspectTemplateFile('{"format":"other"}').fileError).toMatch(/not a Naviqo template/);
    const newer = JSON.parse(serialiseTemplates([t]));
    expect(inspectTemplateFile(JSON.stringify({ ...newer, fileVersion: 99 })).fileError).toMatch(/newer/);
    expect(inspectTemplateFile(JSON.stringify({ ...newer, schemaVersion: SCHEMA_VERSION + 1 })).fileError).toMatch(/newer/);
  });

  it('keeps valid templates from a partly damaged file and reports the rest', () => {
    const good = templateFromProject(source(), 'Good');
    const bad = { ...templateFromProject(source(), 'Bad'), tree: [{ nonsense: true }] };
    const file = { ...JSON.parse(serialiseTemplates([good])), templates: [good, bad] };
    const result = inspectTemplateFile(JSON.stringify(file));
    expect(result.templates.map((t) => t.name)).toEqual(['Good']);
    expect(result.problems).toHaveLength(1);
  });

  it('refuses unsafe URLs and migrates old template files', () => {
    const t = templateFromProject(source(), 'Unsafe');
    t.tree[0].url = 'javascript:alert(1)';
    expect(parseTemplate(JSON.parse(JSON.stringify(t))).ok).toBe(false);
    const old = JSON.parse(JSON.stringify(templateFromProject(source(), 'Old'))) as Record<string, any>;
    delete old.layout.iconPlacement; delete old.layout.breakpoints; delete old.layout.mega;
    expect(parseTemplate(old, 1).ok).toBe(true);
  });

  it('deletes without disturbing others and carries on past damaged entries', () => {
    const a = templateFromProject(source(), 'A');
    const b = templateFromProject(source(), 'B');
    saveTemplates([a, b]);
    localStorage.setItem('naviqo:templates', JSON.stringify([...JSON.parse(localStorage.getItem('naviqo:templates')!), { id: 'broken' }]));
    expect(loadTemplates().problems).toHaveLength(1);
    deleteTemplate(a.id);
    expect(loadTemplates().templates.map((t) => t.name)).toEqual(['B']);
    expect(JSON.parse(localStorage.getItem('naviqo:templates')!)).toHaveLength(2); // the damaged entry is preserved
  });
});

describe('design tokens', () => {
  it('exports every token grouped, and re-imports to the same look', () => {
    const project = projectFromTemplate('saas');
    project.design = { themeId: 'saas', overrides: { accent: '#ff0066', radius: 2 } };
    const file = tokenFileFor(project, 'Brand');
    expect(Object.keys(file.tokens)).toEqual(expect.arrayContaining(['theme', 'colour', 'typography', 'spacing', 'border', 'icons', 'breakpoints']));
    const parsed = parseTokens(serialiseTokens(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const other = projectFromTemplate('business');
    const styled = applyTokens(other, parsed.set);
    expect(styled.design.themeId).toBe('saas');
    expect(styled.design.overrides.accent).toBe('#ff0066');
    expect(styled.design.overrides.radius).toBe(2);
    expect(styled.layout.breakpoints).toEqual(project.layout.breakpoints);
  });

  it('never touches navigation content', () => {
    const project = projectFromTemplate('saas');
    const parsed = parseTokens(serialiseTokens(tokenFileFor(projectFromTemplate('corporate'), 'x')));
    if (!parsed.ok) throw new Error(parsed.error);
    const styled = applyTokens(project, parsed.set);
    expect(styled.tree).toEqual(project.tree);
    expect(styled.name).toBe(project.name);
  });

  it('applies a partial file and leaves the rest alone', () => {
    const base = projectFromTemplate('saas');
    base.design.overrides = { radius: 9 };
    const parsed = parseTokens(JSON.stringify({ format: 'naviqo.tokens', fileVersion: 1, name: 'Colours', tokens: { colour: { accent: '#112233' } } }));
    if (!parsed.ok) throw new Error(parsed.error);
    const styled = applyTokens(base, parsed.set);
    expect(styled.design.overrides).toEqual({ radius: 9, accent: '#112233' });
    expect(styled.design.themeId).toBe(base.design.themeId);
  });

  it('rejects bad values with the group and token named', () => {
    const bad = (tokens: unknown) => parseTokens(JSON.stringify({ format: 'naviqo.tokens', fileVersion: 1, name: 'x', tokens }));
    expect(bad({ colour: { accent: 'red' } })).toMatchObject({ ok: false, error: expect.stringContaining('colour.accent') });
    expect(bad({ spacing: { spacing: 999 } })).toMatchObject({ ok: false, error: expect.stringContaining('spacing.spacing') });
    expect(bad({ colour: { nonsense: '#fff' } })).toMatchObject({ ok: false, error: expect.stringContaining('unknown token') });
    expect(bad({ breakpoints: { tablet: 700, mobile: 900 } })).toMatchObject({ ok: false });
    expect(bad({ theme: 'neon' })).toMatchObject({ ok: false });
    expect(parseTokens('{"format":"naviqo.tokens","fileVersion":9,"name":"x","tokens":{}}')).toMatchObject({ ok: false, error: expect.stringContaining('newer') });
    expect(parseTokens('not json').ok).toBe(false);
    expect(parseTokens('{"format":"x"}').ok).toBe(false);
  });

  it('keeps a library of saved design systems', () => {
    const file = tokenFileFor(projectFromTemplate('saas'), 'Brand');
    expect(saveDesignSystem({ id: 'a', name: 'Brand', savedAt: '', file })).toBe(true);
    expect(loadDesignSystems().map((d) => d.name)).toEqual(['Brand']);
  });
});

describe('version history', () => {
  const project = () => projectFromTemplate('saas');

  it('saves, lists newest first and restores a validated copy with the right identity', () => {
    const p = project();
    saveVersion(p, 'First', 'manual', new Date('2026-01-01T10:00:00Z'));
    const edited = { ...p, tree: p.tree.slice(0, 2) };
    saveVersion(edited, 'Second', 'manual', new Date('2026-01-02T10:00:00Z'));
    const list = listVersions(p.id);
    expect(list.map((v) => v.label)).toEqual(['Second', 'First']);
    expect(list[1].items).toBe(flatten(p.tree).length);
    expect(typeof list[0].score).toBe('number');
    const restored = restoreVersion(list[1], 'target-id');
    expect(restored.ok && restored.project.id).toBe('target-id');
    expect(restored.ok && restored.project.tree).toEqual(p.tree);
  });

  it('refuses to restore a corrupted version', () => {
    const p = project();
    saveVersion(p, 'x');
    const [v] = listVersions(p.id);
    expect(restoreVersion({ ...v, project: { nonsense: 1 } }, p.id).ok).toBe(false);
  });

  it('snapshots automatically only when something changed and not too often', () => {
    const p = project();
    expect(autoSnapshot(p, new Date('2026-01-01T10:00:00Z'))).not.toBeNull();
    expect(autoSnapshot(p, new Date('2026-01-01T10:30:00Z'))).toBeNull(); // unchanged
    const edited = { ...p, tree: [...p.tree, createItem({ label: 'More' })] };
    expect(autoSnapshot(edited, new Date('2026-01-01T10:05:00Z'))).toBeNull(); // too soon
    expect(autoSnapshot(edited, new Date('2026-01-01T10:45:00Z'))).not.toBeNull();
    expect(autoSnapshot({ ...p, tree: [] , id: 'empty' })).toBeNull(); // nothing worth keeping
  });

  it('keeps at most the limit, dropping automatic snapshots first', () => {
    const p = project();
    saveVersion(p, 'Keep me', 'manual', new Date('2026-01-01T00:00:00Z'));
    for (let i = 0; i < MAX_VERSIONS + 5; i++) saveVersion(p, `auto ${i}`, 'auto', new Date(Date.UTC(2026, 1, 1, 0, i)));
    const list = listVersions(p.id);
    expect(list).toHaveLength(MAX_VERSIONS);
    expect(list.some((v) => v.label === 'Keep me')).toBe(true);
    clearVersions(p.id);
    expect(listVersions(p.id)).toEqual([]);
  });

  it('survives unreadable storage', () => {
    localStorage.setItem('naviqo:versions:x', '{broken');
    expect(listVersions('x')).toEqual([]);
  });
});

describe('comparing versions', () => {
  it('describes additions, removals, renames, moves, relinks and settings', () => {
    const before = projectFromTemplate('saas');
    const after = structuredClone(before);
    const [product, solutions] = after.tree;
    after.tree[2] = { ...after.tree[2], label: 'Plans', url: '/plans' };
    after.tree[3] = { ...createItem({ label: 'Brand new', url: '/n' }), id: 'new1' };
    const moved = product.children[0].children.pop()!;
    solutions.children.push(moved);
    after.tree = after.tree.filter((i) => i.label !== 'Docs');
    after.pattern = 'horizontal';
    const diff = diffProjects(before, after);
    expect(diff.renamed.map((r) => `${r.from}→${r.label}`)).toContain('Pricing→Plans');
    expect(diff.relinked[0]).toMatchObject({ from: '/pricing', to: '/plans' });
    expect(diff.moved.map((m) => m.label)).toContain(moved.label);
    expect(diff.removed.map((r) => r.label)).toContain('Docs');
    expect(diff.added.map((r) => r.label)).toEqual(expect.arrayContaining(['Brand new']));
    expect(diff.settings.join()).toMatch(/Pattern/);
    expect(diffSummary(diff)).toMatch(/added/);
    expect(diffProjects(before, structuredClone(before))).toMatchObject({ identical: true });
    expect(diffSummary(diffProjects(before, before))).toBe('No differences.');
  });
});

describe('navigation health', () => {
  it('scores a healthy, small structure well and explains the score', () => {
    const report = computeHealth(projectFromTemplate('business'));
    expect(report.score).toBeGreaterThanOrEqual(70);
    expect(report.categories.map((c) => c.id)).toEqual(['hierarchy', 'labels', 'links', 'grouping', 'responsive', 'accessibility']);
    expect(report.categories.reduce((n, c) => n + c.weight, 0)).toBeCloseTo(1);
    const lost = report.contributions.reduce((n, c) => n + c.lost, 0);
    expect(100 - lost).toBeCloseTo(report.score, 0);
    expect(report.disclaimer).toMatch(/not measured user behaviour/);
  });

  it('finds specific, named problems', () => {
    const p = projectFromTemplate('business');
    p.tree = [
      createItem({ label: 'New item' }),
      createItem({ label: 'More', url: '/x' }),
      createItem({ label: 'Services', url: '/same', children: [createItem({ label: 'Alpha', url: '/same' }), createItem({ label: 'Alpha', url: '/a' })] }),
      createItem({ label: 'Lonely', behaviour: 'dropdown', linkType: 'none', children: [createItem({ label: 'Only child', url: '/o' })] }),
      createItem({ label: 'Empty group', behaviour: 'dropdown', linkType: 'none' }),
    ];
    const report = computeHealth(p);
    const rule = (id: string) => report.categories.flatMap((c) => c.rules).find((r) => r.id === id)!;
    expect(rule('empty').items).toContain('New item');
    expect(rule('generic').items).toContain('More');
    expect(rule('duplicate-labels').items).toEqual(['Alpha', 'Alpha']);
    expect(rule('duplicate-destinations').items.length).toBeGreaterThan(1);
    expect(rule('single-child').items).toContain('Lonely');
    expect(rule('empty-groups').items).toContain('Empty group');
    expect(rule('placeholders').items).toContain('New item');
    expect(report.score).toBeLessThan(computeHealth(projectFromTemplate('business')).score);
    expect(report.contributions[0].lost).toBeGreaterThanOrEqual(report.contributions[report.contributions.length - 1].lost);
  });

  it('measures depth and phone complexity', () => {
    const deep = projectFromTemplate('business');
    let node = createItem({ label: 'Leaf', url: '/l' });
    for (const label of ['E', 'D', 'C', 'B']) node = createItem({ label, behaviour: 'dropdown', children: [node] });
    deep.tree = [node];
    const rules = computeHealth(deep).categories.flatMap((c) => c.rules);
    expect(rules.find((r) => r.id === 'depth')!.score).toBeLessThan(0.2);
    expect(rules.find((r) => r.id === 'phone-taps')!.score).toBeLessThan(0.2);
  });

  it('flags items whose wording belongs to another section', () => {
    const p = projectFromTemplate('business');
    p.tree = [
      createItem({ label: 'Pricing', url: '/pricing', children: [createItem({ label: 'Plans', url: '/p1' }), createItem({ label: 'Support hours', url: '/p2' })] }),
      createItem({ label: 'Support', url: '/support', children: [createItem({ label: 'Pricing tiers', url: '/s1' }), createItem({ label: 'Contact us', url: '/s2' })] }),
    ];
    const overlap = computeHealth(p).categories.flatMap((c) => c.rules).find((r) => r.id === 'overlap')!;
    expect(overlap.items.join()).toMatch(/Pricing tiers/);
    expect(overlap.items.join()).toMatch(/Support hours/);
  });

  it('handles an empty project and records history', () => {
    const p = projectFromTemplate('blank');
    expect(() => computeHealth(p)).not.toThrow();
    const business = projectFromTemplate('business');
    recordHealth(business, 'first');
    const history = recordHealth(business, 'second');
    expect(history.map((h) => h.note)).toEqual(['first', 'second']);
    expect(loadHealthHistory(business.id)).toHaveLength(2);
    expect(Object.keys(history[0].categories)).toHaveLength(6);
  });

  it('copes with a large tree quickly', () => {
    const p = projectFromTemplate('business');
    p.tree = Array.from({ length: 8 }, (_, t) => createItem({ label: `S${t}`, behaviour: 'dropdown', children: Array.from({ length: 40 }, (_, c) => createItem({ label: `Item ${t}-${c}`, url: `/${t}/${c}`, children: Array.from({ length: 5 }, (_, g) => createItem({ label: `Sub ${g}`, url: `/${t}/${c}/${g}` })) })) }));
    const started = performance.now();
    computeHealth(p);
    expect(performance.now() - started).toBeLessThan(2500);
  });
});

describe('project organisation', () => {
  const make = (name: string, extra: Partial<Project> = {}): Project => ({ ...projectFromTemplate('business'), name, ...extra });

  it('searches names, descriptions, tags and item labels, and hides archived projects', () => {
    const a = make('Harbour site', { tags: ['client'], updatedAt: '2026-01-02' });
    const b = make('Archive me', { archived: true, updatedAt: '2026-01-03' });
    const c = make('Shop', { description: 'Garden supplies', updatedAt: '2026-01-04' });
    const all = [a, b, c];
    expect(searchProjects(all, 'client').map((p) => p.name)).toEqual(['Harbour site']);
    expect(searchProjects(all, 'garden').map((p) => p.name)).toEqual(['Shop']);
    expect(searchProjects(all, 'consulting').length).toBe(3);
    expect(searchProjects(all, 'harbour client').length).toBe(1);
    expect(searchProjects(all, 'zzz')).toEqual([]);
    expect(visibleProjects(all, { query: '', archived: false }).map((p) => p.name)).toEqual(['Shop', 'Harbour site']);
    expect(visibleProjects(all, { query: '', archived: true }).map((p) => p.name)).toEqual(['Archive me']);
  });
});

describe('Pro preview', () => {
  it('opens the new browser-only Pro features and keeps unbuilt ones locked', () => {
    for (const f of ['codeExport', 'advancedTemplates', 'customTemplates', 'designSystems', 'versionHistory', 'healthReports'] as const) {
      expect(isProPreview(f)).toBe(true);
      expect(hasFeature(f)).toBe(true);
      expect(hasFeature(f, 'free')).toBe(true);
    }
    for (const f of ['aiReview', 'urlAnalysis', 'sharePreviews'] as const) {
      expect(hasFeature(f)).toBe(false);
      expect(FEATURES[f]).toBe('pro');
    }
    expect(PRO_PREVIEW).not.toContain('unlimitedVariations');
    expect(variationLimit()).toBe(FREE_VARIATION_LIMIT);
  });
});
