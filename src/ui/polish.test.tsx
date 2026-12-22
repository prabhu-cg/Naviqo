import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { projectFromTemplate } from '../model/templates';
import { useStore } from '../state/store';
import { App } from './App';

const state = () => useStore.getState();
const preview = () => screen.getByRole('region', { name: 'Navigation preview' });
const layers = () => screen.getByRole('region', { name: 'Navigation layers' });
/** The name button of a layer row. */
const layer = (name: string) => Array.from(layers().querySelectorAll<HTMLElement>('.layer-name')).find((b) => b.querySelector('span')?.textContent === name)!;

const workspace = (template = 'saas') => {
  localStorage.clear();
  act(() => { state().init(); state().setMode('form'); state().open(projectFromTemplate(template)); });
  render(<App />);
  return userEvent.setup();
};

describe('layer actions are in a right-click menu', () => {

  it('has no toolbar, and the menu offers every action for the item that was clicked', async () => {
    workspace();
    expect(screen.queryByRole('toolbar')).toBeNull();
    fireEvent.contextMenu(layer('Pricing'));
    const menu = screen.getByRole('menu', { name: 'Actions for Pricing' });
    expect(within(menu).getAllByRole('menuitem').map((i) => i.textContent?.trim())).toEqual([
      'Add child', 'Add sibling', 'Duplicate', 'Move up', 'Move down', 'Nest under previous', 'Move out one level', 'Delete',
    ]);
    expect(state().selectedId).toBe(state().project!.tree[2].id);
    expect(within(menu).getByRole('menuitem', { name: 'Move out one level' })).toBeDisabled(); // already top level
    expect(within(menu).getByRole('menuitem', { name: 'Move up' })).toBeEnabled();
  });

  it('runs an action and closes; Escape closes without acting', async () => {
    const user = workspace();
    const before = state().project!.tree.length;
    fireEvent.contextMenu(layer('Docs'));
    await user.click(screen.getByRole('menuitem', { name: 'Move up' }));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(state().project!.tree.map((i) => i.label).slice(-2)).toEqual(['Docs', 'Pricing']);
    fireEvent.contextMenu(layer('Docs'));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(state().project!.tree).toHaveLength(before);
  });

  it('disables moves that are not possible and deletes through the usual confirmation', async () => {
    const user = workspace();
    fireEvent.contextMenu(layer('Product'));
    expect(screen.getByRole('menuitem', { name: 'Move up' })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: 'Nest under previous' })).toBeDisabled();
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('closes when the pointer goes elsewhere', () => {
    workspace();
    fireEvent.contextMenu(layer('Pricing'));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('workspace header and panels', () => {
  it('shows the save state at the bottom of the layers panel, not in the header', () => {
    workspace();
    expect(within(layers()).getByText('Saved in this browser')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Editing mode' }).closest('header')).not.toHaveTextContent('Saved in this browser');
  });

  it('has no Preview only mode', () => {
    workspace();
    const modes = screen.getByRole('group', { name: 'Editing mode' });
    expect(within(modes).getAllByRole('button').map((b) => b.textContent)).toEqual(['Form', 'Visual']);
  });

  it('has one Export button whose menu holds code and JSON', async () => {
    const user = workspace();
    expect(screen.queryByRole('button', { name: 'Export JSON' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Export code' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Export' }));
    expect(within(screen.getByRole('menu', { name: 'Export' })).getAllByRole('menuitem').map((i) => i.textContent?.trim())).toEqual(['Export code', 'Export JSON']);
  });

  it('titles the right panel and puts its collapse button beside the title', async () => {
    const user = workspace();
    const properties = screen.getByRole('region', { name: 'Properties' });
    const head = within(properties).getByRole('heading', { name: 'Properties' }).parentElement!;
    const collapse = within(head).getByRole('button', { name: 'Collapse properties panel' });
    await user.click(collapse);
    expect(screen.queryByRole('region', { name: 'Properties' })).toBeNull();
  });

  it('keeps every tab in one scrollable row and the Checks filter likewise', () => {
    workspace();
    const strip = screen.getByRole('tablist', { name: 'Properties' });
    expect(within(strip).getAllByRole('tab').map((t) => t.textContent?.replace(/\d+$/, ''))).toEqual(['Item', 'Design', 'Mega', 'Ideas', 'Checks', 'Health', 'Project']);
  });
});

describe('full screen preview', () => {
  it('shows only the live preview and its three size tabs, then returns', async () => {
    const user = workspace();
    await user.click(screen.getByRole('button', { name: 'Full screen preview' }));
    expect(screen.queryByRole('group', { name: 'Editing mode' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Projects/ })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Navigation layers' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Properties' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Form editor' })).toBeNull();
    const sizes = screen.getByRole('group', { name: 'Viewport' });
    expect(within(sizes).getAllByRole('button').map((b) => b.textContent?.trim())).toEqual(['Desktop', 'Tablet', 'Mobile']);
    expect(preview()).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Exit full screen' }));
    expect(screen.getByRole('group', { name: 'Editing mode' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Properties' })).toBeInTheDocument();
  });

  it('Escape leaves full screen', async () => {
    const user = workspace();
    await user.click(screen.getByRole('button', { name: 'Full screen preview' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('group', { name: 'Editing mode' })).toBeInTheDocument();
  });
});

describe('the preview keeps a menu open while you edit', () => {
  it('closes after a link is followed, but stays open when focus moves to the panels and shows the edit at once', async () => {
    const user = workspace('business');
    const trigger = within(preview()).getByRole('button', { name: 'Services' });
    await user.click(trigger);
    await user.click(within(preview()).getByRole('link', { name: /Consulting/ }));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger);
    // A link in the bar itself closes the open menu too.
    await user.click(within(preview()).getByRole('link', { name: 'Contact' }));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger);
    // Editing in the properties panel does not close the menu, and the open menu reflects the change.
    act(() => state().select(state().project!.tree[2].id));
    await user.click(screen.getByLabelText('Label'));
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    act(() => { state().patchItem(state().project!.tree[1].children[0].id, { label: 'Advisory' }); });
    expect(within(preview()).getByRole('link', { name: /Advisory/ })).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
  });

  it('a menu in the compare view or elsewhere without the editor flag still closes on outside click', async () => {
    // The flag lives on the editor preview only; the renderer's own default is unchanged.
    const { NavRenderer } = await import('../renderers/NavRenderer');
    const project = projectFromTemplate('business');
    render(<div><button type="button">outside</button><NavRenderer pattern="horizontal" tree={project.tree} layout={project.layout} viewport="desktop" /></div>);
    const trigger = screen.getByRole('button', { name: 'Services' });
    await userEvent.setup().click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.setup().click(screen.getByRole('button', { name: 'outside' }));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('dashboard header', () => {
  const dashboard = () => {
    localStorage.clear();
    act(() => { state().init(); state().close(); });
    render(<App />);
    return userEvent.setup();
  };

  it('holds the theme toggle, New project and one Backup & import menu, all in one header', async () => {
    const user = dashboard();
    const header = screen.getByRole('heading', { name: 'Projects' }).closest('header')!;
    expect(within(header).getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: /Switch to (dark|light) theme/ })).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: /New project/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back up all' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Import JSON' })).toBeNull();
    await user.click(within(header).getByRole('button', { name: 'Backup & import' }));
    expect(within(screen.getByRole('menu')).getAllByRole('menuitem').map((i) => i.textContent?.trim())).toEqual(['Back up all', 'Import JSON']);
    // The theme toggle is no longer in the sidebar.
    expect(within(screen.getByRole('navigation', { name: 'Dashboard' }).parentElement!).queryByRole('button', { name: /Switch to/ })).toBeNull();
  });

  it('shows Projects and Examples as different views, with the current one marked', async () => {
    const user = dashboard();
    const nav = screen.getByRole('navigation', { name: 'Dashboard' });
    expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { level: 1, name: 'Projects' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Start from an example' })).toBeNull();

    await user.click(within(nav).getByRole('link', { name: 'Examples' }));
    expect(within(nav).getByRole('link', { name: 'Examples' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Projects' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('heading', { level: 1, name: 'Examples' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Start from an example' })).toBeInTheDocument();
    expect(screen.queryByText(/No projects yet/)).toBeNull();
    expect(window.location.hash).toBe('#examples');

    await user.click(within(nav).getByRole('link', { name: 'Projects' }));
    expect(screen.getByText(/No projects yet/)).toBeInTheDocument();
    expect(window.location.hash).toBe('');
  });
});
