import { projectFromTemplate, TEMPLATES } from '../model/templates';
import { createItem } from '../model/factory';
import { PATTERNS, type Project } from '../model/types';
import { inlineVars } from './css';
import { DEFAULT_EXPORT_OPTIONS, EXPORT_FORMATS, generateExport, hasErrors, zipExport, type ExportOptions } from './index';
import { bracketProblem } from './validate';
import { crc32 } from './zip';

const opts = (over: Partial<ExportOptions> = {}): ExportOptions => ({ ...DEFAULT_EXPORT_OPTIONS, ...over });
const content = (result: ReturnType<typeof generateExport>, path: string) => {
  const file = result.files.find((f) => f.path === path);
  if (!file) throw new Error(`no ${path}; have ${result.files.map((f) => f.path).join(', ')}`);
  return file.content as string;
};

describe('export output is valid for every template, pattern and format', () => {
  for (const template of TEMPLATES.filter((t) => t.id !== 'blank')) {
    for (const pattern of PATTERNS) {
      for (const format of EXPORT_FORMATS) {
        it(`${template.id} as ${pattern} → ${format}`, () => {
          const project: Project = { ...projectFromTemplate(template.id), pattern };
          const result = generateExport(project, opts({ format }));
          expect(result.issues.filter((i) => i.severity === 'error'), JSON.stringify(result.issues)).toEqual([]);
          expect(result.files.length).toBeGreaterThan(1);
        });
      }
    }
  }
});

describe('options', () => {
  const project = projectFromTemplate('saas');

  it('refuses an empty selection and an empty navigation', () => {
    expect(hasErrors(generateExport(project, opts({ desktop: false, mobile: false })))).toBe(true);
    expect(hasErrors(generateExport({ ...project, tree: [] }, opts()))).toBe(true);
  });

  it('exports desktop only or mobile only', () => {
    const desktop = generateExport(project, opts({ mobile: false }));
    expect(content(desktop, 'navigation.html')).not.toContain('data-nv-mobile');
    expect(content(desktop, 'navigation.css')).not.toContain('.nv-phone { display');
    const mobile = generateExport(project, opts({ desktop: false }));
    expect(content(mobile, 'navigation.html')).not.toContain('data-nv-menubar');
    expect(content(mobile, 'navigation.html')).toContain('data-nv-mobile');
  });

  it('writes static values instead of custom properties when asked', () => {
    const variables = content(generateExport(project, opts()), 'navigation.css');
    expect(variables).toContain('--nv-accent:');
    const fixed = content(generateExport(project, opts({ css: 'static' })), 'navigation.css');
    expect(fixed).not.toMatch(/var\(\s*--nv-/);
    expect(fixed).not.toContain('--nv-accent:');
  });

  it('can leave icons out', () => {
    const withIcons = content(generateExport(project, opts()), 'navigation.html');
    const without = content(generateExport(project, opts({ icons: 'none' })), 'navigation.html');
    expect(withIcons.match(/class="nv-icon"/g)?.length ?? 0).toBeGreaterThan(0);
    expect(without).not.toContain('class="nv-icon"');
    expect(without).toContain('<svg'); // the chevrons and menu button remain
  });

  it('exports the chosen variation', () => {
    const variation = { id: 'v1', name: 'Dark', source: 'manual' as const, pattern: 'sidebar' as const, design: { themeId: 'corporate' as const, overrides: {} }, layout: project.layout, createdAt: '' };
    const result = generateExport({ ...project, variations: [variation] }, opts({ variationId: 'v1' }));
    expect(content(result, 'navigation.html')).toContain('data-nv-sidebar');
    expect(content(result, 'navigation.css')).toContain('#10243e'); // the corporate theme's background
  });
});

describe('what the output must never contain', () => {
  it('neutralises unsafe links and escapes text', () => {
    const project = projectFromTemplate('business');
    project.tree = [createItem({ label: '<img src=x onerror=alert(1)>', url: 'javascript:alert(1)', linkType: 'custom', badge: '"><script>' })];
    const html = content(generateExport(project, opts()), 'navigation.html');
    expect(html).not.toMatch(/javascript:/i);
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    const react = content(generateExport(project, opts({ format: 'react' })), 'src/navigation/navigation.data.ts');
    expect(react).not.toMatch(/javascript:/i);
  });

  it('has no inline event handlers or script in the fragment', () => {
    const html = content(generateExport(projectFromTemplate('shop'), opts()), 'navigation.html');
    expect(html).not.toMatch(/\son[a-z]+=/i);
    expect(html).not.toContain('<script');
  });

  it('extracts uploaded images into files and drops unsafe image addresses', () => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    const project = projectFromTemplate('saas');
    project.tree[0] = { ...project.tree[0], image: png, children: [{ ...project.tree[0].children[0] ?? createItem(), image: 'javascript:alert(1)' }] };
    const html = generateExport(project, opts());
    const image = html.files.find((f) => f.path.startsWith('assets/images/'));
    expect(image?.content).toBeInstanceOf(Uint8Array);
    expect(Array.from((image!.content as Uint8Array).slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect(html.files.map((f) => f.path).filter((p) => p.startsWith('assets/')).length).toBe(1);
    const react = generateExport(project, opts({ format: 'react' }));
    expect(react.files.some((f) => f.path.startsWith('public/navigation-assets/'))).toBe(true);
    expect(content(react, 'src/navigation/navigation.data.ts')).not.toContain('data:image');
  });
});

describe('small utilities', () => {
  it('inlines nested variables and fallbacks', () => {
    expect(inlineVars('a { color: var(--x); b: var(--y, 3px); c: var(--z, var(--x)); d: var(--none); }', { '--x': 'red', '--y': '1px' }))
      .toBe('a { color: red; b: 1px; c: red; d: var(--none); }');
    expect(inlineVars('x: var(--a)', { '--a': 'var(--b)', '--b': '5' })).toBe('x: 5');
  });

  it('finds unbalanced brackets and ignores strings and comments', () => {
    expect(bracketProblem("const a = { b: [1, 2], c: '}' }; // )\n`${(1)}`")).toBeNull();
    expect(bracketProblem('function f( {')).toMatch(/Unexpected|Unclosed/);
  });

  it('writes a ZIP with correct checksums and names', () => {
    const files = [{ path: 'a/hello.txt', content: 'héllo' }, { path: 'b.bin', content: new Uint8Array([1, 2, 3]) }];
    const zip = zipExport({ options: opts(), folder: 'x', files, issues: [] });
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50);
    expect(view.getUint16(zip.length - 12, true)).toBe(2);
    const dir = view.getUint32(zip.length - 6, true);
    expect(view.getUint32(dir, true)).toBe(0x02014b50);
    const crc = view.getUint32(dir + 16, true);
    expect(crc).toBe(crc32(new TextEncoder().encode('héllo')));
    expect(new TextDecoder().decode(zip.slice(30, 30 + 'x/a/hello.txt'.length))).toBe('x/a/hello.txt');
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });
});
