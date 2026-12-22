import { fireEvent } from '@testing-library/react';
import { createItem } from '../model/factory';
import { projectFromTemplate } from '../model/templates';
import type { MobileVariant, Pattern, Project } from '../model/types';
import { DEFAULT_EXPORT_OPTIONS, generateExport } from './index';

function mount(project: Project, over: { pattern?: Pattern; variant?: MobileVariant; collapsed?: boolean } = {}) {
  const p: Project = {
    ...project,
    pattern: over.pattern ?? project.pattern,
    layout: { ...project.layout, mobileVariant: over.variant ?? project.layout.mobileVariant, sidebarCollapsed: over.collapsed ?? false },
  };
  const result = generateExport(p, DEFAULT_EXPORT_OPTIONS);
  const get = (path: string) => result.files.find((f) => f.path === path)!.content as string;
  document.body.innerHTML = get('navigation.html');
  new Function(get('navigation.js'))();
  return document.body;
}

const q = <T extends Element>(selector: string, root: ParentNode = document) => root.querySelector<T>(selector)!;
const open = (el: Element) => el.getAttribute('aria-expanded') === 'true';
const key = (el: Element, k: string, init: KeyboardEventInit = {}) => fireEvent.keyDown(el, { key: k, bubbles: true, ...init });

afterEach(() => { document.body.innerHTML = ''; document.documentElement.style.overflow = ''; window.history.pushState({}, '', '/'); });

describe('exported dropdown menu', () => {
  it('opens one panel at a time and closes on Escape, returning focus', () => {
    mount(projectFromTemplate('saas'), { pattern: 'horizontal' });
    const triggers = Array.from(document.querySelectorAll<HTMLElement>('.nv-desktop [data-trigger]'));
    expect(triggers.length).toBeGreaterThan(1);
    triggers.forEach((t) => expect(open(t)).toBe(false));
    fireEvent.click(triggers[0]);
    expect(open(triggers[0])).toBe(true);
    expect(q<HTMLElement>(`#${triggers[0].getAttribute('aria-controls')}`).hidden).toBe(false);
    fireEvent.click(triggers[1]);
    expect(open(triggers[0])).toBe(false);
    expect(open(triggers[1])).toBe(true);
    triggers[1].focus();
    key(triggers[1], 'Escape');
    expect(open(triggers[1])).toBe(false);
    expect(document.activeElement).toBe(triggers[1]);
  });

  it('closes when the visitor clicks elsewhere or focuses outside', () => {
    mount(projectFromTemplate('saas'), { pattern: 'horizontal' });
    const trigger = q<HTMLElement>('.nv-desktop [data-trigger]');
    fireEvent.click(trigger);
    expect(open(trigger)).toBe(true);
    fireEvent.pointerDown(document.body);
    expect(open(trigger)).toBe(false);
  });

  it('opens with ArrowDown and moves focus through the panel', () => {
    mount(projectFromTemplate('saas'), { pattern: 'horizontal' });
    const trigger = q<HTMLElement>('.nv-desktop [data-trigger]');
    trigger.focus();
    key(trigger, 'ArrowDown');
    expect(open(trigger)).toBe(true);
    const links = Array.from(q(`#${trigger.getAttribute('aria-controls')}`).querySelectorAll<HTMLElement>('a[href]'));
    expect(document.activeElement).toBe(links[0]);
    key(links[0], 'ArrowDown');
    expect(document.activeElement).toBe(links[1]);
    key(links[1], 'ArrowUp');
    expect(document.activeElement).toBe(links[0]);
  });

  it('moves between top-level items with the side arrows', () => {
    mount(projectFromTemplate('saas'), { pattern: 'horizontal' });
    const tops = Array.from(document.querySelectorAll<HTMLElement>('.nv-desktop .nv-row > .nv-top')).map((li) => li.querySelector<HTMLElement>('a[href], button')!);
    tops[0].focus();
    key(tops[0], 'ArrowRight');
    expect(document.activeElement).toBe(tops[1]);
    key(tops[1], 'ArrowLeft');
    expect(document.activeElement).toBe(tops[0]);
  });

  it('works for the mega menu', () => {
    mount(projectFromTemplate('saas'), { pattern: 'mega' });
    const trigger = q<HTMLElement>('.nv-desktop [data-trigger]');
    fireEvent.click(trigger);
    expect(q(`#${trigger.getAttribute('aria-controls')}`).querySelector('.nv-mega-inner')).not.toBeNull();
  });
});

describe('exported phone navigation', () => {
  const phone = () => q<HTMLElement>('.nv-phone [data-nv-open]');

  it('drawer: opens as a dialog, traps focus, drills in and out, closes with Escape', () => {
    mount(projectFromTemplate('saas'), { variant: 'drawer' });
    const overlay = q<HTMLElement>('[data-nv-overlay]');
    expect(overlay.hidden).toBe(true);
    phone().focus();
    fireEvent.click(phone());
    expect(overlay.hidden).toBe(false);
    expect(open(phone())).toBe(true);
    expect(q('.nv-sheet').getAttribute('role')).toBe('dialog');
    expect(q('.nv-sheet').getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(q('[data-nv-initial-focus]'));
    expect(document.documentElement.style.overflow).toBe('hidden');

    const drill = q<HTMLElement>('[data-drill-panel=""] [data-drill-to]');
    fireEvent.click(drill);
    const level = q<HTMLElement>(`[data-drill-panel="${drill.getAttribute('data-drill-to')}"]`);
    expect(level.hidden).toBe(false);
    expect(q<HTMLElement>('[data-drill-panel=""]').hidden).toBe(true);
    expect(document.activeElement).toBe(q('.nv-back', level));
    fireEvent.click(q('.nv-back', level));
    expect(q<HTMLElement>('[data-drill-panel=""]').hidden).toBe(false);

    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.nv-sheet a[href], .nv-sheet button')).filter((n) => !n.closest('[hidden]'));
    nodes[nodes.length - 1].focus();
    key(nodes[nodes.length - 1], 'Tab');
    expect(document.activeElement).toBe(nodes[0]);
    nodes[0].focus();
    key(nodes[0], 'Tab', { shiftKey: true });
    expect(document.activeElement).toBe(nodes[nodes.length - 1]);

    key(q('.nv-sheet'), 'Escape');
    expect(overlay.hidden).toBe(true);
    expect(open(phone())).toBe(false);
    expect(document.activeElement).toBe(phone());
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('full screen has no scrim and the drawer has one', () => {
    mount(projectFromTemplate('saas'), { variant: 'fullscreen' });
    expect(document.querySelector('.nv-scrim')).toBeNull();
    mount(projectFromTemplate('saas'), { variant: 'drawer' });
    fireEvent.click(phone());
    fireEvent.click(q('.nv-scrim'));
    expect(q<HTMLElement>('[data-nv-overlay]').hidden).toBe(true);
  });

  it('accordion: opens inline and sections expand in place', () => {
    mount(projectFromTemplate('saas'), { variant: 'accordion' });
    const panel = q<HTMLElement>('#nv-mobile-panel');
    expect(panel.hidden).toBe(true);
    fireEvent.click(phone());
    expect(panel.hidden).toBe(false);
    expect(phone().getAttribute('aria-label')).toBe('Close menu');
    const section = q<HTMLElement>('[data-toggle]', panel);
    expect(open(section)).toBe(false);
    fireEvent.click(section);
    expect(open(section)).toBe(true);
    expect(q<HTMLElement>(`#${section.getAttribute('aria-controls')}`).hidden).toBe(false);
    key(phone(), 'Escape');
    expect(panel.hidden).toBe(true);
    expect(document.activeElement).toBe(phone());
  });

  it('shows only what the phone is meant to show', () => {
    const project = projectFromTemplate('business');
    project.tree[0] = { ...project.tree[0], label: 'DesktopOnly', visibility: { desktop: true, tablet: true, mobile: false } };
    mount(project);
    // Still shown on tablets, so it is in the compact menu and the stylesheet hides it on phones.
    const inMenu = [...document.querySelectorAll('.nv-phone li')].find((li) => li.textContent === 'DesktopOnly');
    expect(inMenu).toHaveAttribute('data-hide-mobile');
    expect(q('.nv-desktop').textContent).toContain('DesktopOnly');
  });
});

describe('exported sidebar', () => {
  it('expands sections and collapses to a rail', () => {
    mount(projectFromTemplate('docs'), { pattern: 'sidebar' });
    const section = q<HTMLElement>('.nv-sidebar [data-toggle]');
    expect(open(section)).toBe(false);
    fireEvent.click(section);
    expect(open(section)).toBe(true);
    const toggle = q<HTMLElement>('[data-sidebar-toggle]');
    expect(toggle.getAttribute('aria-label')).toBe('Collapse sidebar');
    fireEvent.click(toggle);
    expect(q('.nv-sidebar').classList.contains('is-rail')).toBe(true);
    expect(toggle.getAttribute('aria-label')).toBe('Expand sidebar');
    expect(open(toggle)).toBe(false);
    const other = Array.from(document.querySelectorAll<HTMLElement>('.nv-sidebar [data-toggle]')).find((b) => !open(b))!;
    fireEvent.click(other);
    expect(q('.nv-sidebar').classList.contains('is-rail')).toBe(false);
    expect(open(other)).toBe(true);
  });

  it('can start collapsed', () => {
    mount(projectFromTemplate('docs'), { pattern: 'sidebar', collapsed: true });
    expect(q('.nv-sidebar').classList.contains('is-rail')).toBe(true);
  });
});

describe('current page', () => {
  it('marks the link for the page being viewed and its menu', () => {
    window.history.pushState({}, '', '/pricing');
    const project = projectFromTemplate('business');
    project.tree = [createItem({ label: 'Home', url: '/' }), createItem({ label: 'Pricing', url: '/pricing' })];
    mount(project, { pattern: 'horizontal' });
    const current = Array.from(document.querySelectorAll('.nv-desktop a[aria-current="page"]'));
    expect(current.map((a) => a.textContent)).toEqual(['Pricing']);
  });
});
