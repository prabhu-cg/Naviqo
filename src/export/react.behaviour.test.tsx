// @vitest-environment jsdom
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { projectFromTemplate } from '../model/templates';
import type { MobileVariant, Pattern } from '../model/types';
import { DEFAULT_EXPORT_OPTIONS, generateExport } from './index';

const ROOT = resolve(__dirname, '__generated__');

function write(name: string, pattern: Pattern, variant: MobileVariant = 'drawer', template = 'saas'): string {
  const project = projectFromTemplate(template);
  project.pattern = pattern;
  project.layout = { ...project.layout, mobileVariant: variant };
  const result = generateExport(project, { ...DEFAULT_EXPORT_OPTIONS, format: 'react' });
  expect(result.issues.filter((i) => i.severity === 'error')).toEqual([]);
  const base = join(ROOT, name);
  for (const file of result.files) {
    const path = join(base, file.path);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file.content);
  }
  return base;
}

async function load(dir: string): Promise<{ Navigation: (props: { currentPath?: string }) => ReactElement }> {
  return import(/* @vite-ignore */ join(dir, 'src/navigation/index.ts'));
}

const triggers = () => Array.from(document.querySelectorAll<HTMLElement>('.nv-desktop [data-trigger]'));

beforeAll(() => rmSync(ROOT, { recursive: true, force: true }));
afterAll(() => rmSync(ROOT, { recursive: true, force: true }));

describe('exported React components', () => {
  it('compile under strict TypeScript for every pattern and mobile variant', () => {
    for (const [name, pattern, variant] of [['h', 'horizontal', 'drawer'], ['m', 'mega', 'fullscreen'], ['s', 'sidebar', 'accordion']] as const) write(`tsc-${name}`, pattern, variant);
    writeFileSync(join(ROOT, 'tsconfig.json'), JSON.stringify({
      extends: '../../../tsconfig.json',
      compilerOptions: { noEmit: true },
      include: ['./**/*.ts', './**/*.tsx'],
    }));
    let output = '';
    try {
      output = execFileSync(resolve(__dirname, '../../node_modules/.bin/tsc'), ['-p', join(ROOT, 'tsconfig.json')], { encoding: 'utf8', stdio: 'pipe' });
    } catch (error) {
      output = String((error as { stdout?: string }).stdout ?? error);
    }
    expect(output).toBe('');
  }, 120_000);

  it('horizontal: opens a dropdown, closes with Escape, marks the current page', async () => {
    const { Navigation } = await load(write('h', 'horizontal'));
    render(<Navigation currentPath="/pricing" />);
    const [first, second] = triggers();
    expect(first.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(second);
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(second.getAttribute('aria-expanded')).toBe('true');
    second.focus();
    fireEvent.keyDown(second, { key: 'Escape' });
    expect(second.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(second);
    expect(document.querySelector('.nv-desktop a[aria-current="page"]')?.getAttribute('href')).toBe('/pricing');
  });

  it('mega: renders the panel', async () => {
    const { Navigation } = await load(write('m', 'mega'));
    render(<Navigation />);
    fireEvent.click(triggers()[0]);
    expect(document.querySelector('.nv-mega-inner')).not.toBeNull();
  });

  it('sidebar: sections expand and the rail toggles', async () => {
    const { Navigation } = await load(write('s', 'sidebar', 'drawer', 'docs'));
    render(<Navigation />);
    const section = document.querySelector<HTMLElement>('.nv-sidebar [aria-controls]')!;
    expect(section.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(section);
    expect(section.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(document.querySelector('.nv-sidebar')!.classList.contains('is-rail')).toBe(true);
  });

  it('phone drawer: dialog, drill-down, focus return', async () => {
    const { Navigation } = await load(write('d', 'horizontal', 'drawer'));
    render(<Navigation />);
    const opener = screen.getByRole('button', { name: 'Open menu' });
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Menu' });
    expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Close menu' }));
    const drill = dialog.querySelector<HTMLElement>('button.nv-trigger')!;
    fireEvent.click(drill);
    expect(within(dialog).getByRole('button', { name: /Back/ })).toBeTruthy();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open menu' }));
  });

  it('phone accordion', async () => {
    const { Navigation } = await load(write('a', 'horizontal', 'accordion'));
    render(<Navigation />);
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    const nav = screen.getByRole('navigation', { name: 'Mobile' });
    const section = nav.querySelector<HTMLElement>('[aria-controls]')!;
    fireEvent.click(section);
    expect(section.getAttribute('aria-expanded')).toBe('true');
  });
});
