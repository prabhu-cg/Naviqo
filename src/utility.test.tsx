import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { generateExport } from './export';
import { createItem, createProject } from './model/factory';
import { parseProject } from './model/schema';
import type { Project, UtilityNav, Viewport } from './model/types';
import { NavRenderer } from './renderers/NavRenderer';
import { InfoTip } from './ui/InfoTip';

const utility: UtilityNav = {
  enabled: true,
  left: [{ id: 'u1', label: 'Support', url: '/support', icon: '', links: [] }],
  right: [{ id: 'u2', label: 'English', url: '', icon: 'globe', links: [{ id: 'u3', label: 'Deutsch', url: '/de' }] }],
};

function project(withUtility = true): Project {
  const p = createProject({
    name: 'Shop',
    pattern: 'mega',
    tree: [createItem({
      label: 'Products', behaviour: 'dropdown',
      children: [createItem({
        label: 'Tools', url: '/tools',
        children: [createItem({ label: 'Deep pick', url: '/pick', featured: true }), createItem({ label: 'Sub title', url: '/s', isGroupHeading: true })],
      })],
    })],
  });
  if (withUtility) p.layout.utility = utility;
  return p;
}

const show = (p: Project, viewport: Viewport = 'desktop') =>
  render(<NavRenderer pattern={p.pattern} tree={p.tree} layout={p.layout} viewport={viewport} />);

describe('utility bar', () => {
  it('is off unless turned on', () => {
    show(project(false));
    expect(screen.queryByRole('navigation', { name: 'Utility' })).not.toBeInTheDocument();
  });

  it('shows links and a language menu above the bar', async () => {
    show(project());
    expect(screen.getByRole('link', { name: 'Support' })).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByRole('link', { name: 'Deutsch' })).toHaveAttribute('href', '/de');
  });

  it('shows a chosen icon even when the menu has icons turned off', () => {
    const p = project();
    p.layout.showIcons = false;
    show(p);
    expect(screen.getByRole('button', { name: 'English' }).querySelector('.nv-icon')).toBeInTheDocument();
  });

  it('is one header with the menu, so both take the header position', () => {
    const { container } = show(project());
    const head = container.querySelector('.nv-head')!;
    expect(head.querySelector('.nv-utility')).toBeInTheDocument();
    expect(head.querySelector('.nv-megabar')).toBeInTheDocument();
  });

  it('moves into the compact menu on a tablet', async () => {
    show(project(), 'tablet');
    expect(screen.queryByRole('link', { name: 'Support' })).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.getByRole('link', { name: 'Deutsch' })).toBeInTheDocument();
  });

  it('survives saving and loading', () => {
    const result = parseProject(JSON.parse(JSON.stringify(project())));
    expect(result.ok && result.project.layout.utility).toEqual(utility);
  });

  it.each(['html', 'react'] as const)('is part of the %s export', (format) => {
    const result = generateExport(project(), { format, variationId: null, desktop: true, mobile: true, css: 'variables', icons: 'inline-svg' });
    expect(result.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const all = result.files.map((f) => (typeof f.content === 'string' ? f.content : '')).join('\n');
    expect(all).toContain('nv-utility');
    expect(all).toContain('Deutsch');
  });
});

describe('property help', () => {
  it('shows on focus and closes with Escape', async () => {
    render(<InfoTip about="Badge" text="A small tag." />);
    const user = userEvent.setup();
    await user.tab();
    expect(screen.getByRole('button', { name: 'About badge' })).toHaveAccessibleDescription('A small tag.');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

describe('featured and group heading at any depth', () => {
  it('moves a featured group, with its links, into the side area', async () => {
    const p = project(false);
    p.tree[0].children[0] = { ...p.tree[0].children[0], featured: true, image: '/tools.png' };
    const { container } = show(p);
    await userEvent.setup().click(screen.getByRole('button', { name: /Products/ }));
    const side = container.querySelector('.nv-feature')!;
    expect(side.textContent).toContain('Tools');
    expect(side.textContent).toContain('Sub title');
    expect(side.querySelector('img')).toHaveAttribute('src', '/tools.png');
    expect(container.querySelector('.nv-columns')!.textContent).not.toContain('Tools');
  });

  it('lifts a featured link out of its group and styles a nested heading', async () => {
    const { container } = show(project());
    await userEvent.setup().click(screen.getByRole('button', { name: /Products/ }));
    expect(container.querySelector('.nv-feature')!.textContent).toContain('Deep pick');
    expect(container.querySelector('.nv-columns')!.textContent).not.toContain('Deep pick');
    expect(screen.getByRole('link', { name: /Sub title/ })).toHaveClass('nv-heading');
  });
});
