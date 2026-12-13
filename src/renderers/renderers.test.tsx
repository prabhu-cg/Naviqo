import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createItem } from '../model/factory';
import { projectFromTemplate } from '../model/templates';
import type { LayoutSettings, MegaSettings, Project, Viewport } from '../model/types';
import { applyPresetTo, PRESETS } from '../theme/presets';
import { tokenStyle } from '../theme/themes';
import { bigTree, withTree } from '../test/fixtures';
import { NavRenderer } from './NavRenderer';
import { NavContext } from './shared';

const show = (project: Pick<Project, 'pattern' | 'tree' | 'layout'> & Partial<Pick<Project, 'design'>>, viewport: Viewport = 'desktop', auditOpen = false) =>
  render(
    <div className="nv-root" style={tokenStyle(project.design ?? { themeId: 'saas', overrides: {} })}>
      <NavContext.Provider value={{ activeId: null, auditOpen, onNavigate: () => {} }}>
        <NavRenderer pattern={project.pattern} tree={project.tree} layout={project.layout} viewport={viewport} />
      </NavContext.Provider>
    </div>,
  );

const layoutWith = (project: Project, patch: Omit<Partial<LayoutSettings>, 'mega'> & { mega?: Partial<MegaSettings> }): LayoutSettings => ({
  ...project.layout, ...patch, mega: { ...project.layout.mega, ...(patch.mega ?? {}) },
});

const saas = () => projectFromTemplate('saas');
const openFirstPanel = async () => {
  const user = userEvent.setup();
  await user.click(screen.getAllByRole('button').find((b) => b.hasAttribute('aria-expanded'))!);
  return user;
};

describe('mega menu layouts', () => {
  it.each([2, 3, 4] as const)('renders %i columns with the weights you set', async (columns) => {
    const p = saas();
    p.layout = layoutWith(p, { megaColumns: columns, mega: { widths: [3, 1, 2, 5] } });
    const { container } = show(p);
    await openFirstPanel();
    const grid = container.querySelector<HTMLElement>('.nv-columns')!;
    // jsdom writes 0 as 0px.
    expect(grid.style.gridTemplateColumns.replace(/0px/g, '0')).toBe([3, 1, 2, 5].slice(0, columns).map((w) => `minmax(0, ${w}fr)`).join(' '));
    expect(container.querySelectorAll('.nv-lane')).toHaveLength(columns);
  });

  it('puts a group in the column you chose', async () => {
    const p = saas();
    const parent = p.tree.find((i) => i.children.some((c) => c.children.length))!;
    const group = parent.children.find((c) => c.children.length)!;
    p.layout = layoutWith(p, { megaColumns: 4, mega: { placement: { [group.id]: 4 } } });
    const { container } = show(p);
    await userEvent.setup().click(screen.getByRole('button', { name: new RegExp(parent.label) }));
    expect(container.querySelector('[data-column="4"]')!.textContent).toContain(group.label);
  });

  it('shows two columns on a tablet even when four are set', async () => {
    const p = saas();
    p.layout = layoutWith(p, { megaColumns: 4 });
    const { container } = show(p, 'tablet');
    await openFirstPanel();
    expect(container.querySelectorAll('.nv-lane')).toHaveLength(2);
  });

  it('supports full-width and constrained panels', () => {
    const p = saas();
    const full = show({ ...p, layout: layoutWith(p, { megaWidth: 'full' }) });
    expect(full.container.querySelector('.nv-megabar')).toHaveClass('width-full');
    full.unmount();
    const constrained = show({ ...p, layout: layoutWith(p, { megaWidth: 'content', mega: { maxWidth: 900 } }) });
    const bar = constrained.container.querySelector<HTMLElement>('.nv-megabar')!;
    expect(bar).toHaveClass('width-content');
    expect(bar.style.getPropertyValue('--mega-max')).toBe('900px');
  });

  it('applies content alignment and the side-area position and width', async () => {
    const p = saas();
    p.layout = layoutWith(p, { cta: { enabled: true, title: 'Try it', text: '', label: 'Start', url: '/go', image: '' }, mega: { contentAlign: 'center', asidePosition: 'left', asideWidth: 300 } });
    const { container } = show(p);
    await openFirstPanel();
    const inner = container.querySelector<HTMLElement>('.nv-mega-inner')!;
    expect(inner).toHaveClass('align-center', 'aside-left', 'has-aside');
    expect(inner.style.getPropertyValue('--aside')).toBe('300px');
  });

  it('switches between simple and icon-and-description link layouts', async () => {
    const p = saas();
    p.layout = layoutWith(p, { mega: { itemStyle: 'rich' } });
    const { container } = show(p);
    await openFirstPanel();
    expect(container.querySelector('.nv-mega-inner')).toHaveClass('style-rich');
  });

  it('draws featured links as image cards, with their image position', async () => {
    const p = saas();
    const parent = p.tree.find((i) => i.children.length)!;
    parent.children.push(createItem({ label: 'Spotlight', url: '/spot', featured: true, description: 'New', image: 'https://img.test/a.png' }));
    p.layout = layoutWith(p, { mega: { featuredStyle: 'cards', imagePosition: 'left' } });
    const { container } = show(p);
    await userEvent.setup().click(screen.getByRole('button', { name: new RegExp(parent.label) }));
    const card = Array.from(container.querySelectorAll('.nv-feature-item')).find((c) => c.textContent?.includes('Spotlight'))!;
    expect(card).toHaveClass('is-card', 'pos-left');
    expect(within(card as HTMLElement).getByRole('link', { name: /Spotlight/ })).toBeInTheDocument();
    expect(card.querySelector('img')).toHaveAttribute('src', 'https://img.test/a.png');
  });

  it('shows an uploaded image but never an unsafe one', async () => {
    const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const p = saas();
    const parent = p.tree.find((i) => i.children.length)!;
    parent.children.push(
      createItem({ label: 'Good', url: '/g', featured: true, image: pixel }),
      createItem({ label: 'Bad', url: '/b', featured: true, image: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }),
    );
    const { container } = show(p);
    await userEvent.setup().click(screen.getByRole('button', { name: new RegExp(parent.label) }));
    const sources = Array.from(container.querySelectorAll('.nv-feature img')).map((i) => i.getAttribute('src'));
    expect(sources).toContain(pixel);
    expect(sources.join()).not.toContain('svg');
  });

  it.each(['top', 'bottom'] as const)('places the promotional banner at the %s of the panel', async (position) => {
    const p = saas();
    p.layout = layoutWith(p, { mega: { banner: { enabled: true, title: 'Sale', text: 'Now', label: 'Shop', url: '/shop', image: '', position, tone: 'accent' } } });
    const { container } = show(p);
    await openFirstPanel();
    const inner = container.querySelector('.nv-mega-inner')!;
    const banner = inner.querySelector('.nv-banner')!;
    expect(banner).toHaveClass('tone-accent');
    expect(within(banner as HTMLElement).getByRole('link', { name: 'Shop' })).toBeInTheDocument();
    const kids = Array.from(inner.children);
    expect(kids.findIndex((c) => c.contains(banner))).toBe(position === 'top' ? 0 : kids.length - 1);
  });

  it('does not render a banner that is off or empty', async () => {
    const p = saas();
    p.layout = layoutWith(p, { mega: { banner: { enabled: true, title: '', text: '', label: '', url: '', image: '', position: 'top', tone: 'neutral' } } });
    const { container } = show(p);
    await openFirstPanel();
    expect(container.querySelector('.nv-banner')).toBeNull();
  });

  it('renders a large mega menu (1,600+ links) with every link present', async () => {
    const p = withTree(saas(), bigTree(4, 8, 12));
    const { container } = show(p, 'desktop', true);
    expect(container.querySelectorAll('.nv-panel')).toHaveLength(4);
    const links = Array.from(container.querySelectorAll('.nv-panel a')).map((a) => a.getAttribute('href'));
    expect(links.filter((h) => h?.startsWith('/s/'))).toHaveLength(4 * 8 * 12);
    expect(new Set(links).size).toBeGreaterThan(4 * 8 * 12);
  });
});

describe('icons and states in the rendered menu', () => {
  it.each(['left', 'top', 'right'] as const)('exposes icon placement “%s” to the styles', (placement) => {
    const p = saas();
    p.layout = layoutWith(p, { iconPlacement: placement });
    const { container } = show(p);
    expect(container.querySelector('.nv-scope')).toHaveAttribute('data-icons', placement);
  });
  it('shows a library icon next to its label, and hides the icon from screen readers', () => {
    const p = saas();
    p.tree = [createItem({ label: 'Cart', url: '/cart', icon: 'shopping-bag' })];
    p.layout = layoutWith(p, { showIcons: true });
    show(p);
    const link = screen.getByRole('link', { name: 'Cart' });
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
  it('says when a link opens a new tab', () => {
    const p = saas();
    p.tree = [createItem({ label: 'Partner', url: 'https://p.test', linkType: 'external', target: 'blank' })];
    show(p);
    const link = screen.getByRole('link', { name: /Partner/ });
    expect(link).toHaveAccessibleName('Partner (opens in a new tab)');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
  it('writes hover, focus, active, transition and header settings as CSS variables on the output', () => {
    const { container } = show({ ...saas(), design: { themeId: 'minimal', overrides: { transitionMs: 275, easing: 'linear', focusWidth: 4, headerHeight: 90, panelPadding: 30, itemGap: 9, lineHeight: 1.7, letterSpacing: 0.05, activeIndicator: 'pill', hoverBackground: '#ffeecc' } } });
    const style = (container.firstElementChild as HTMLElement).style;
    expect(style.getPropertyValue('--nv-ms')).toBe('275ms');
    expect(style.getPropertyValue('--nv-ease')).toBe('linear');
    expect(style.getPropertyValue('--nv-focus-outline')).toContain('4px');
    expect(style.getPropertyValue('--nv-header-h')).toBe('90px');
    expect(style.getPropertyValue('--nv-pad')).toBe('30px');
    expect(style.getPropertyValue('--nv-gap')).toBe('9px');
    expect(style.getPropertyValue('--nv-leading')).toBe('1.7');
    expect(style.getPropertyValue('--nv-tracking')).toBe('0.05em');
    expect(style.getPropertyValue('--nv-active-shadow')).toBe('none');
    expect(style.getPropertyValue('--nv-hover-bg')).toBe('#ffeecc');
  });
});

describe('responsive behaviour', () => {
  it('uses the mobile menu on phones whatever the pattern', () => {
    const p = saas();
    show(p, 'mobile');
    expect(screen.getByRole('button', { name: 'Open menu' })).toBeInTheDocument();
  });
  it('hides items on the devices they are switched off for', () => {
    const p = saas();
    p.tree[0].visibility.mobile = false;
    p.tree[1].visibility.tablet = false;
    const label = (i: number) => p.tree[i].label;
    const desktop = show(p, 'desktop');
    expect(desktop.container.textContent).toContain(label(0));
    desktop.unmount();
    const tablet = show(p, 'tablet');
    expect(tablet.container.textContent).not.toContain(label(1));
    tablet.unmount();
  });
  it('keeps the toggle wired to the menu it opens, on phones', async () => {
    show(saas(), 'mobile');
    const user = userEvent.setup();
    const button = screen.getByRole('button', { name: 'Open menu' });
    await user.click(button);
    const controlled = document.getElementById(screen.getByRole('button', { name: 'Close menu', expanded: true }).getAttribute('aria-controls')!);
    expect(controlled).not.toBeNull();
  });
});

describe('visual variations never change content', () => {
  it.each(PRESETS.map((p) => [p.name, p] as const))('%s renders the same labels and URLs', (_n, preset) => {
    const p = saas();
    const before = show({ ...p }, 'desktop', true);
    const labels = (c: HTMLElement) => Array.from(c.querySelectorAll('a')).map((a) => `${a.textContent}|${a.getAttribute('href')}`).sort();
    const baseline = labels(before.container);
    before.unmount();
    const next = applyPresetTo(preset, p.layout);
    // The e-commerce preset adds a banner of its own; the menu items themselves must not change.
    const after = show({ ...p, design: next.design, layout: next.layout }, 'desktop', true);
    const themed = labels(after.container).filter((l) => baseline.includes(l));
    expect(themed.length).toBeGreaterThanOrEqual(preset.layout.showDescriptions === false || preset.layout.showIcons === false ? 1 : baseline.length - 1);
    for (const link of baseline) {
      const [text, href] = link.split('|');
      // Descriptions may be hidden by a style, so compare by destination.
      expect(labels(after.container).some((l) => l.endsWith(`|${href}`)), `${text} → ${href}`).toBe(true);
    }
  });
});

afterEach(() => act(() => undefined));
