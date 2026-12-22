import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { generateExport } from './export';
import { watchHeader } from './export/react-template/utils';
import { createItem, createProject } from './model/factory';
import { parseProject } from './model/schema';
import { NavRenderer } from './renderers/NavRenderer';
import { NavContext } from './renderers/shared';

const project = (headerPosition: 'hide' | 'shrink' | 'transparent') => {
  const p = createProject({ name: 'H', pattern: 'mega', tree: [createItem({ label: 'Docs', url: '/docs' })] });
  p.design.overrides = { headerPosition };
  return p;
};

const scrollTo = (y: number) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  window.dispatchEvent(new Event('scroll'));
};

describe('headers that react to scrolling', () => {
  afterEach(() => scrollTo(0));

  it('hides going down and returns going up', () => {
    const head = document.body.appendChild(document.createElement('div'));
    const stop = watchHeader(head, 'hide');
    scrollTo(300);
    expect(head).toHaveClass('is-scrolled', 'is-hidden');
    scrollTo(200);
    expect(head).not.toHaveClass('is-hidden');
    stop();
    expect(head.className).toBe('');
    head.remove();
  });

  it('shrinks only after a little scrolling, then holds until near the top', () => {
    const head = document.body.appendChild(document.createElement('div'));
    const stop = watchHeader(head, 'shrink');
    scrollTo(30);
    expect(head).not.toHaveClass('is-scrolled');
    scrollTo(90);
    scrollTo(30);
    expect(head).toHaveClass('is-scrolled');
    scrollTo(0);
    expect(head).not.toHaveClass('is-scrolled');
    stop();
    head.remove();
  });

  it.each(['hide', 'shrink', 'transparent'] as const)('marks the %s header in the preview, saved files and both exports', (position) => {
    const p = project(position);
    const { container } = render(
      <NavContext.Provider value={{ activeId: null, onNavigate: () => {}, headerBehaviour: position }}>
        <NavRenderer pattern={p.pattern} tree={p.tree} layout={p.layout} viewport="desktop" />
      </NavContext.Provider>,
    );
    expect(container.querySelector('.nv-head')).toHaveAttribute('data-nv-scroll', position);
    expect(parseProject(JSON.parse(JSON.stringify(p))).ok).toBe(true);
    for (const format of ['html', 'react'] as const) {
      const result = generateExport(p, { format, variationId: null, desktop: true, mobile: true, css: 'variables', icons: 'inline-svg' });
      expect(result.issues.filter((i) => i.severity === 'error')).toEqual([]);
      const all = result.files.map((f) => (typeof f.content === 'string' ? f.content : '')).join('\n');
      const hero = result.files.some((f) => f.path === 'assets/images/demo-hero.svg');
      expect(hero).toBe(format === 'html' && position === 'transparent');
      expect(all).toContain(format === 'html' ? `data-nv-scroll="${position}"` : `"headerBehaviour": "${position}"`);
    }
  });
});
