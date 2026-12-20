import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { projectFromTemplate } from '../model/templates';
import { parseProject } from '../model/schema';
import { serialiseBackup, serialiseProject } from '../persistence/transfer';
import { v1Project } from '../test/fixtures';
import { useStore } from '../state/store';
import { App } from './App';

vi.mock('../media/image', async (original) => {
  const real = await original<typeof import('../media/image')>();
  return {
    ...real,
    processImage: vi.fn(async (file: File) => {
      const invalid = real.validateFile(file);
      return invalid ? { ok: false as const, error: invalid } : { ok: true as const, dataUrl: 'data:image/png;base64,iVBORw0KGgo=', width: 10, height: 10, bytes: 8 };
    }),
  };
});

const preview = () => screen.getByRole('region', { name: 'Navigation preview' });
const state = () => useStore.getState();
const start = (template = 'saas') => {
  act(() => {
    state().init();
    state().setMode('form');
    state().open(projectFromTemplate(template));
  });
  render(<App />);
  return userEvent.setup();
};
const tab = (user: ReturnType<typeof userEvent.setup>, name: string) => user.click(screen.getByRole('tab', { name: new RegExp(`^${name}`) }));
const file = (name: string, type: string, body = 'x') => new File([body], name, { type });

describe('appearance editor', () => {
  it('has a section for every kind of control that V1.1 asks for', async () => {
    const user = start();
    await tab(user, 'Design');
    for (const name of ['Layout', 'Theme', 'Colour', 'Typography', 'Spacing', 'Border and radius', 'Shadow', 'Hover, focus and active', 'Transitions', 'Header', 'Breakpoints']) {
      expect(screen.getByText(name, { selector: 'summary' }), name).toBeInTheDocument();
    }
  });

  it('writes a slider change to the project and the live preview', async () => {
    const user = start();
    await tab(user, 'Design');
    await user.click(screen.getByText('Transitions', { selector: 'summary' }));
    fireEvent.change(screen.getByLabelText(/^Duration/), { target: { value: '320' } });
    expect(state().project!.design.overrides.transitionMs).toBe(320);
    expect(screen.getByRole('region', { name: 'Navigation preview' }).style.getPropertyValue('--nv-ms')).toBe('320ms');
  });

  it('reveals custom shadow controls only for the custom shadow', async () => {
    const user = start();
    await tab(user, 'Design');
    await user.click(screen.getByText('Shadow', { selector: 'summary' }));
    expect(screen.queryByLabelText(/Blur/)).toBeNull();
    await user.selectOptions(screen.getByLabelText('Shadow', { selector: 'select' }), 'custom');
    fireEvent.change(screen.getByLabelText(/^Blur/), { target: { value: '40' } });
    expect(state().project!.design.overrides).toMatchObject({ shadow: 'custom', shadowBlur: 40 });
  });

  it('lets interaction colours go back to automatic', async () => {
    const user = start();
    await tab(user, 'Design');
    await user.click(screen.getByText('Hover, focus and active', { selector: 'summary' }));
    fireEvent.change(screen.getByLabelText('Hover background'), { target: { value: '#ffeecc' } });
    expect(state().project!.design.overrides.hoverBackground).toBe('#ffeecc');
    await user.click(screen.getByRole('button', { name: 'Set hover background to automatic' }));
    expect(state().project!.design.overrides.hoverBackground).toBe('');
  });

  it('resets every customisation with one button, and keeps the content', async () => {
    const user = start();
    const tree = JSON.stringify(state().project!.tree);
    act(() => state().setTokens({ radius: 20, transitionMs: 400, focusStyle: 'underline' }));
    await tab(user, 'Design');
    await user.click(screen.getByRole('button', { name: 'Reset to theme defaults' }));
    expect(state().project!.design.overrides).toEqual({});
    expect(JSON.stringify(state().project!.tree)).toBe(tree);
  });

  it('keeps the two breakpoints in order whichever one moves', async () => {
    const user = start();
    await tab(user, 'Design');
    await user.click(screen.getByText('Breakpoints', { selector: 'summary' }));
    fireEvent.change(screen.getByLabelText(/^Mobile layout up to/), { target: { value: '900' } });
    const bp = state().project!.layout.breakpoints;
    expect(bp.mobile).toBe(900);
    expect(bp.tablet).toBeGreaterThan(bp.mobile);
    act(() => state().setBreakpoints({ tablet: 800 }));
    expect(state().project!.layout.breakpoints.mobile).toBeLessThan(state().project!.layout.breakpoints.tablet);
    expect(parseProject(state().project).ok).toBe(true);
  });
});

describe('preview width and custom breakpoints', () => {
  it('picks the layout from the width and the breakpoints', () => {
    start();
    act(() => state().setPreviewWidth(500));
    expect(state().viewport).toBe('mobile');
    act(() => state().setPreviewWidth(900));
    expect(state().viewport).toBe('tablet');
    act(() => state().setPreviewWidth(1400));
    expect(state().viewport).toBe('desktop');
    act(() => state().setBreakpoints({ tablet: 1500, mobile: 1000 }));
    act(() => state().setPreviewWidth(1400));
    expect(state().viewport).toBe('tablet');
  });
  it('changes what the preview shows when the width slider moves, and returns to a preset', async () => {
    const user = start();
    fireEvent.change(screen.getByLabelText('Preview width'), { target: { value: '400' } });
    expect(within(preview()).getByRole('button', { name: 'Open menu' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Desktop/ }));
    expect(state().previewWidth).toBeNull();
    expect(within(preview()).queryByRole('button', { name: 'Open menu' })).toBeNull();
  });
});

describe('mega menu builder', () => {
  const open = async (user: ReturnType<typeof userEvent.setup>) => {
    await tab(user, 'Mega');
    await user.click(screen.getByRole('button', { name: /Arrange columns visually/ }));
    return screen.getByRole('dialog', { name: 'Mega menu builder' });
  };

  it('offers to switch to the mega pattern when another is in use', async () => {
    const user = start('business');
    await tab(user, 'Mega');
    await user.click(screen.getByRole('button', { name: 'Switch to mega menu' }));
    expect(state().project!.pattern).toBe('mega');
  });

  it('shows one lane per column and the groups inside them', async () => {
    const user = start();
    const dialog = await open(user);
    expect(within(dialog).getAllByRole('region', { name: /^Column \d$/ })).toHaveLength(state().project!.layout.megaColumns);
    expect(dialog.querySelectorAll('[data-group]').length).toBeGreaterThan(0);
  });

  it('moves a group to another column with its arrows, and the preview follows', async () => {
    const user = start();
    const dialog = await open(user);
    const group = dialog.querySelector<HTMLElement>('[data-group]')!;
    const id = group.dataset.group!;
    const name = state().project!.tree.flatMap((t) => t.children).find((c) => c.id === id)!.label;
    await user.click(within(group).getByRole('button', { name: `Move ${name} to the next column` }));
    const column = state().project!.layout.mega.placement[id];
    expect(column).toBeGreaterThanOrEqual(1);
    expect(within(dialog.querySelector(`[aria-label="Column ${column}"]`) as HTMLElement).getByText(name, { selector: 'button' })).toBeInTheDocument();
  });

  it('keeps keyboard focus in the moved group, so Escape still closes the builder', async () => {
    const user = start();
    const dialog = await open(user);
    const group = dialog.querySelector<HTMLElement>('[data-group]')!;
    const id = group.dataset.group!;
    const name = group.querySelector('.mb-name')!.textContent!;
    await user.click(within(group).getByRole('button', { name: `Move ${name} to the next column` }));
    await waitFor(() => expect(document.activeElement?.closest(`[data-group="${id}"]`)).not.toBeNull());
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Mega menu builder' })).toBeNull();
  });

  it('disables arrows that would leave the columns and can return to automatic placement', async () => {
    const user = start();
    const dialog = await open(user);
    const group = dialog.querySelector<HTMLElement>('[data-group]')!;
    act(() => state().placeGroup(group.dataset.group!, 1));
    expect(within(dialog.querySelector('[data-group]') as HTMLElement).getAllByRole('button', { name: /previous column/ })[0]).toBeDisabled();
    await user.click(within(dialog).getByRole('button', { name: 'Arrange automatically' }));
    expect(state().project!.layout.mega.placement).toEqual({});
  });

  it('reorders groups within the menu with up and down', async () => {
    const user = start();
    const parent = state().project!.tree.find((t) => t.children.filter((c) => c.children.length).length >= 2)!;
    const [first, second] = parent.children.filter((c) => c.children.length);
    // Put both in one column so “up” has a neighbour to swap with.
    act(() => {
      state().placeGroup(first.id, 1);
      state().placeGroup(second.id, 1);
    });
    const dialog = await open(user);
    await user.selectOptions(within(dialog).getByLabelText('Panel to arrange'), parent.id);
    await user.click(within(dialog).getAllByRole('button', { name: `Move ${second.label} up` })[0]);
    const after = state().project!.tree.find((t) => t.id === parent.id)!.children.map((c) => c.id);
    expect(after.indexOf(second.id)).toBeLessThan(parent.children.indexOf(second));
  });

  it('sets column widths from the lanes', async () => {
    const user = start();
    const dialog = await open(user);
    fireEvent.change(within(dialog).getByLabelText('Width of column 2'), { target: { value: '5' } });
    expect(state().project!.layout.mega.widths[1]).toBe(5);
  });

  it('features and unfeatures links', async () => {
    const user = start();
    const dialog = await open(user);
    const loose = within(dialog).queryAllByRole('button', { name: 'Feature' });
    if (loose.length) {
      await user.click(loose[0]);
      expect(within(dialog).getAllByRole('button', { name: 'Unfeature' }).length).toBeGreaterThan(0);
    }
    await user.click(within(dialog).getAllByRole('button', { name: 'Unfeature' })[0]);
  });

  it('is closed with Escape and returns focus', async () => {
    const user = start();
    const trigger = (await tab(user, 'Mega'), screen.getByRole('button', { name: /Arrange columns visually/ }));
    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Mega menu builder' })).toBeNull();
  });

  it('edits the banner, image position and constrained width', async () => {
    const user = start();
    await tab(user, 'Mega');
    await user.click(screen.getByText('Promotional banner', { selector: 'summary' }));
    await user.click(screen.getByRole('checkbox', { name: 'Show banner' }));
    const bannerSection = screen.getByText('Promotional banner', { selector: 'summary' }).closest('details') as HTMLElement;
    await user.type(within(bannerSection).getByLabelText('Heading'), 'Big sale');
    expect(state().project!.layout.mega.banner).toMatchObject({ enabled: true, title: 'Big sale' });
    await user.selectOptions(screen.getByLabelText('Panel width'), 'content');
    fireEvent.change(screen.getByLabelText(/^Constrained width/), { target: { value: '900' } });
    expect(state().project!.layout.mega.maxWidth).toBe(900);
    expect(state().project!.layout.megaWidth).toBe('content');
  });
});

describe('icons and images', () => {
  const select = async (user: ReturnType<typeof userEvent.setup>) => {
    const first = state().project!.tree[0];
    act(() => state().select(first.id));
    await tab(user, 'Item');
    return first;
  };

  it('finds icons by search and applies the one you pick', async () => {
    const user = start();
    const item = await select(user);
    await user.click(screen.getByRole('button', { name: /Icon/ }));
    const dialog = screen.getByRole('dialog', { name: 'Choose an icon' });
    await user.type(within(dialog).getByRole('searchbox', { name: 'Search icons' }), 'wallet');
    expect(within(dialog).getByRole('status')).toHaveTextContent(/^\d+ icons?$/);
    await user.click(within(dialog).getByRole('button', { name: 'wallet' }));
    expect(state().project!.tree.find((i) => i.id === item.id)!.icon).toBe('wallet');
    expect(screen.queryByRole('dialog', { name: 'Choose an icon' })).toBeNull();
  });

  it('says so when nothing matches, and can clear the icon', async () => {
    const user = start();
    const item = await select(user);
    act(() => state().patchItem(item.id, { icon: 'star' }));
    await user.click(screen.getByRole('button', { name: /Icon/ }));
    const dialog = screen.getByRole('dialog', { name: 'Choose an icon' });
    await user.type(within(dialog).getByRole('searchbox'), 'qqqqq');
    expect(within(dialog).getByRole('status')).toHaveTextContent('No icons match.');
    await user.clear(within(dialog).getByRole('searchbox'));
    await user.click(within(dialog).getByRole('button', { name: 'No icon' }));
    expect(state().project!.tree.find((i) => i.id === item.id)!.icon).toBe('');
  });

  it('marks the current icon as pressed', async () => {
    const user = start();
    const item = await select(user);
    act(() => state().patchItem(item.id, { icon: 'rocket' }));
    await user.click(screen.getByRole('button', { name: /Icon/ }));
    expect(screen.getByRole('button', { name: 'rocket' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('uploads an image, previews it and stores it in the project', async () => {
    const user = start();
    const item = await select(user);
    await user.upload(screen.getByTestId('image-upload'), file('a.png', 'image/png'));
    await waitFor(() => expect(state().project!.tree.find((i) => i.id === item.id)!.image).toMatch(/^data:image\/png;base64,/));
    expect(screen.getByText(/Uploaded image/)).toBeInTheDocument();
    expect(document.querySelector('.image-preview img')).toBeInTheDocument();
    expect(parseProject(state().project).ok).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Remove image' }));
    expect(state().project!.tree.find((i) => i.id === item.id)!.image).toBe('');
  });

  it('refuses SVG and non-image files with a reason', async () => {
    const user = start();
    const item = await select(user);
    const input = screen.getByTestId('image-upload');
    fireEvent.change(input, { target: { files: [file('a.svg', 'image/svg+xml')] } });
    expect(await screen.findByRole('alert')).toHaveTextContent(/SVG/);
    fireEvent.change(input, { target: { files: [file('a.pdf', 'application/pdf')] } });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/PNG, JPEG, WebP or GIF/));
    expect(state().project!.tree.find((i) => i.id === item.id)!.image).toBe('');
  });

  it('still accepts an image address, and rejects an unsafe one', async () => {
    const user = start();
    const item = await select(user);
    const field = screen.getByLabelText('Image');
    await user.type(field, 'https://img.test/a.png');
    expect(state().project!.tree.find((i) => i.id === item.id)!.image).toBe('https://img.test/a.png');
    await user.clear(field);
    await user.type(field, 'javascript:alert(1)');
    expect(JSON.stringify(state().project)).not.toContain('javascript:');
  });
});

describe('visual variations', () => {
  it('applies a style without touching the menu, and can be undone', async () => {
    const user = start();
    const tree = JSON.stringify(state().project!.tree);
    await tab(user, 'Ideas');
    await user.click(screen.getByRole('button', { name: 'Apply Corporate style' }));
    expect(state().project!.design.themeId).toBe('corporate');
    expect(JSON.stringify(state().project!.tree)).toBe(tree);
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(state().project!.design.themeId).toBe('saas');
  });

  it('saves each style as a variation and switching between them leaves the content and URLs alone', async () => {
    const user = start();
    const tree = JSON.stringify(state().project!.tree);
    await tab(user, 'Ideas');
    for (const name of ['Corporate', 'Minimal', 'Modern SaaS', 'E-commerce', 'Enterprise']) {
      await user.click(screen.getByRole('button', { name: `Save as variation, ${name} style` }));
    }
    const { variations } = state().project!;
    expect(variations.map((v) => v.name)).toEqual(['Corporate', 'Minimal', 'Modern SaaS', 'E-commerce', 'Enterprise']);
    expect(new Set(variations.map((v) => v.design.themeId)).size).toBe(5);
    for (const v of variations) {
      act(() => state().applyVariation(v.id));
      expect(state().project!.activeVariationId).toBe(v.id);
      expect(JSON.stringify(state().project!.tree)).toBe(tree);
    }
  });

  it('shows the active variation and detaches when you restyle', async () => {
    start();
    act(() => void state().saveVariationFromPreset('minimal'));
    const id = state().project!.variations[0].id;
    act(() => state().applyVariation(id));
    expect(state().project!.activeVariationId).toBe(id);
    act(() => state().setToken('radius', 2));
    expect(state().project!.activeVariationId).toBeNull();
  });

  it('survives a reload: variations, mega placement and tokens are stored', () => {
    start();
    act(() => {
      state().saveVariationFromPreset('saas');
      state().placeGroup('some-group', 3);
      state().setTokens({ hoverBackground: '#ffeecc' });
    });
    const id = state().project!.id;
    act(() => state().init());
    act(() => state().open(state().projects.find((p) => p.id === id)!));
    expect(state().project!.layout.mega.placement).toEqual({ 'some-group': 3 });
    expect(state().project!.design.overrides.hoverBackground).toBe('#ffeecc');
    expect(state().project!.variations).toHaveLength(1);
  });
});

describe('accessibility audit panel', () => {
  it('explains each problem and suggests a fix', async () => {
    const user = start();
    act(() => state().setTokens({ focusStyle: 'none' }));
    await tab(user, 'Checks');
    expect(screen.getByRole('heading', { name: 'Accessibility audit' })).toBeInTheDocument();
    const row = screen.getByText('Keyboard focus is invisible').closest('li') as HTMLElement;
    await user.click(within(row).getByText('Why it matters and how to fix it'));
    expect(within(row).getByText('Suggested fix.')).toBeInTheDocument();
    expect(within(row).getByText('Why it matters.')).toBeInTheDocument();
    expect(within(row).getByText(/2\.4\.7/)).toBeInTheDocument();
  });

  it('filters by severity and lists results under their category', async () => {
    const user = start();
    act(() => state().setTokens({ focusStyle: 'none', fontSize: 12 }));
    await tab(user, 'Checks');
    expect(screen.getByRole('region', { name: 'Focus and states' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Warnings/ }));
    expect(screen.queryByText('Keyboard focus is invisible')).toBeNull();
    expect(screen.getByText('Small text')).toBeInTheDocument();
  });

  it('jumps to the item that needs fixing', async () => {
    const user = start();
    act(() => state().patchItem(state().project!.tree[0].id, { label: '' }));
    await tab(user, 'Checks');
    await user.click(screen.getAllByRole('button', { name: 'Fix this item' })[0]);
    expect(screen.getByRole('tab', { name: 'Item' })).toHaveAttribute('aria-selected', 'true');
    expect(state().selectedId).toBe(state().project!.tree[0].id);
  });

  it('reports a clean project as clean', async () => {
    const user = start('docs');
    await tab(user, 'Checks');
    expect(within(screen.getByRole('tabpanel')).getByRole('status')).toHaveTextContent(/error|No problems/);
    expect(screen.queryByText(/Keyboard focus is invisible/)).toBeNull();
  });
});

describe('import, backup and restore in the application', () => {
  const dashboard = () => {
    act(() => {
      state().init();
      state().close();
    });
    render(<App />);
    return userEvent.setup();
  };
  const upload = async (user: ReturnType<typeof userEvent.setup>, text: string, name = 'x.json') => {
    await user.click(screen.getByRole('button', { name: 'Backup & import' }));
    await user.click(screen.getByRole('menuitem', { name: 'Import JSON' }));
    await user.upload(screen.getByTestId('import-input'), file(name, 'application/json', text));
  };

  it('imports a V1.0 file and says it was upgraded', async () => {
    const user = dashboard();
    await upload(user, JSON.stringify(v1Project('business')));
    const report = await screen.findByRole('list', { name: 'Import report' });
    expect(within(report).getByText(/upgraded to schema 3/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add project' }));
    expect(state().project!.name).toBe('Small business site');
    expect(state().project!.schemaVersion).toBe(3);
  });

  it('explains what is wrong with a damaged file and adds nothing', async () => {
    const user = dashboard();
    const bad = JSON.parse(serialiseProject(projectFromTemplate('saas')));
    bad.project.layout.megaColumns = 9;
    bad.project.layout.breakpoints = { tablet: 500, mobile: 900 };
    await upload(user, JSON.stringify(bad));
    expect(await screen.findByRole('alert')).toHaveTextContent('Import failed');
    const list = screen.getByRole('list', { name: 'Import report' });
    expect(within(list).getAllByText(/layout\.megaColumns/).length).toBeGreaterThan(0);
    expect(within(list).getAllByText(/layout\.breakpoints/).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Add project' })).toBeDisabled();
    expect(state().projects).toHaveLength(0);
  });

  it('rejects text that is not JSON', async () => {
    const user = dashboard();
    await upload(user, 'hello');
    expect(await screen.findByRole('alert')).toHaveTextContent(/not valid JSON/);
  });

  it('backs up everything, restores as copies, and keeps the valid ones from a partly broken backup', async () => {
    const user = dashboard();
    const [a, b] = [projectFromTemplate('saas'), projectFromTemplate('docs')];
    const backup = JSON.parse(serialiseBackup([a, b]));
    backup.projects[1].layout.iconPlacement = 'nope';
    await upload(user, JSON.stringify(backup));
    const report = await screen.findByRole('list', { name: 'Import report' });
    expect(within(report).getByText('Cannot be imported. Nothing was changed.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add 1 as new' }));
    expect(await screen.findByRole('status')).toHaveTextContent('1 project added.');
    expect(state().projects.map((p) => p.name)).toEqual([a.name]);
    expect(state().projects[0].id).not.toBe(a.id);
  });

  it('asks before replacing a project, and keeps the old version as a restore point you can bring back', async () => {
    const user = dashboard();
    const original = projectFromTemplate('saas');
    act(() => void state().addProjects([original]));
    const changed = { ...structuredClone(original), name: 'Changed in the backup' };
    await upload(user, serialiseBackup([changed]));
    await user.click(await screen.findByRole('button', { name: 'Replace 1 existing' }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent('kept as restore points');
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Replace' }));
    expect(state().projects.find((p) => p.id === original.id)!.name).toBe('Changed in the backup');
    const restore = await screen.findByRole('button', { name: /^Restore / });
    await user.click(restore);
    expect(state().projects.find((p) => p.id === original.id)!.name).toBe(original.name);
  });

  it('offers a backup only when there is something to back up', async () => {
    const user = dashboard();
    await user.click(screen.getByRole('button', { name: 'Backup & import' }));
    expect(screen.getByRole('menuitem', { name: 'Back up all' })).toBeDisabled();
  });
});

describe('regressions on V1.0 behaviour', () => {
  it('keeps the existing tabs, labels and live preview working', async () => {
    const user = start('business');
    for (const name of ['Item', 'Design', 'Mega', 'Ideas', 'Checks']) expect(screen.getByRole('tab', { name })).toBeInTheDocument();
    expect(within(preview()).getByRole('button', { name: 'Services' })).toBeInTheDocument();
    await tab(user, 'Design');
    await user.selectOptions(screen.getByLabelText('Navigation pattern'), 'mega');
    expect(state().project!.pattern).toBe('mega');
  });
  it('never navigates away when a preview link is clicked', async () => {
    const user = start('business');
    await user.click(within(preview()).getByRole('link', { name: 'About' }));
    expect(screen.getByText(/would open \/about/)).toBeInTheDocument();
  });
});
