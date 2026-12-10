import { createItem } from './factory';
import { projectDrop } from './dnd';
import { LIMITS, migrate, parseProject } from './schema';
import { projectFromTemplate, TEMPLATES } from './templates';
import { duplicateItem, flatten, indent, moveItem, outdent, removeItem } from './tree';
import { checkUrl, safeHref } from './url';

const tree = () => [
  createItem({ label: 'A', children: [createItem({ label: 'A1' }), createItem({ label: 'A2' })] }),
  createItem({ label: 'B' }),
];
const shape = (items: ReturnType<typeof tree>) => flatten(items).map((f) => `${'-'.repeat(f.depth)}${f.item.label}`);

describe('tree operations', () => {
  it('nests and unnests without losing descendants', () => {
    const t = tree();
    const nested = indent(t, t[1].id);
    expect(shape(nested)).toEqual(['A', '-A1', '-A2', '-B']);
    expect(shape(outdent(nested, t[1].id))).toEqual(['A', '-A1', '-A2', 'B']);
  });

  it('refuses to move an item inside itself', () => {
    const t = tree();
    expect(moveItem(t, t[0].id, t[0].children[0].id, 0)).toBe(t);
  });

  it('duplicates descendants with new IDs', () => {
    const t = tree();
    const { tree: next } = duplicateItem(t, t[0].id);
    const ids = flatten(next).map((f) => f.item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(shape(next)).toEqual(['A', '-A1', '-A2', 'A copy', '-A1', '-A2', 'B']);
  });

  it('removes a whole branch', () => {
    const t = tree();
    expect(shape(removeItem(t, t[0].id))).toEqual(['B']);
  });
});

describe('drag projection', () => {
  it('nests when dragged right and appends into a collapsed parent', () => {
    const t = tree();
    const open = flatten(t);
    expect(projectDrop(t, open, t[1].id, t[1].id, 1, new Set())).toEqual({ depth: 1, parentId: t[0].id, index: 2 });
    const collapsed = new Set([t[0].id]);
    expect(projectDrop(t, flatten(t, collapsed), t[1].id, t[1].id, 1, collapsed)).toEqual({ depth: 1, parentId: t[0].id, index: 2 });
  });

  it('reorders at the same level', () => {
    const t = tree();
    const [a1, a2] = t[0].children;
    expect(projectDrop(t, flatten(t), a2.id, a1.id, 0, new Set())).toEqual({ depth: 1, parentId: t[0].id, index: 0 });
  });
});

describe('URL safety', () => {
  it.each(['javascript:alert(1)', 'JavaScript:alert(1)', ' java\tscript:alert(1)', 'data:text/html,x', 'vbscript:x', 'file:///etc/passwd'])(
    'rejects %j',
    (url) => {
      expect(checkUrl(url, 'custom').level).toBe('error');
      expect(safeHref(url)).toBe('#');
    },
  );

  it.each(['/pricing', '#top', 'https://example.com', 'mailto:a@example.com', 'tel:+4412345'])('allows %j', (url) => {
    expect(safeHref(url)).toBe(url);
  });

  it('flags placeholders and mismatched link types', () => {
    expect(checkUrl('', 'internal').level).toBe('placeholder');
    expect(checkUrl('example.com', 'external').level).toBe('warning');
    expect(checkUrl('//evil.example', 'internal').level).toBe('warning');
  });
});

describe('schema', () => {
  it('accepts every template', () => {
    for (const t of TEMPLATES) expect(parseProject(projectFromTemplate(t.id))).toMatchObject({ ok: true });
  });

  it('rejects unsafe URLs, duplicate IDs, newer versions and oversized trees', () => {
    const p = projectFromTemplate('business');
    const unsafe = structuredClone(p);
    unsafe.tree[0].url = 'javascript:alert(1)';
    expect(parseProject(unsafe)).toMatchObject({ ok: false });

    const dup = structuredClone(p);
    dup.tree[1].id = dup.tree[0].id;
    expect(parseProject(dup)).toMatchObject({ ok: false, error: expect.stringContaining('duplicate') });

    expect(parseProject({ ...p, schemaVersion: 99 })).toMatchObject({ ok: false, error: expect.stringContaining('newer') });

    let deep = createItem();
    for (let i = 0; i < LIMITS.depth; i++) deep = createItem({ children: [deep] });
    expect(parseProject({ ...p, tree: [deep] })).toMatchObject({ ok: false, error: expect.stringContaining('deeply') });
  });

  it('runs migrations in order', () => {
    const out = migrate({ schemaVersion: 0 }, { 0: (d) => ({ ...d, a: 1 }), 1: (d) => ({ ...d, b: 2 }) }, 2);
    expect(out).toEqual({ schemaVersion: 2, a: 1, b: 2 });
    expect(() => migrate({ schemaVersion: 0 }, {}, 1)).toThrow(/No migration/);
  });
});
