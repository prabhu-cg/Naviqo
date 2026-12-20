import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FREE_VARIATION_LIMIT } from '../config/entitlements';
import { runChecks } from '../checks/accessibility';
import { parseProject } from '../model/schema';
import { projectFromTemplate } from '../model/templates';
import { useStore } from '../state/store';
import { App } from './App';

const preview = () => screen.getByRole('region', { name: 'Navigation preview' });
const start = (template: string) => {
  act(() => {
    useStore.getState().init();
    useStore.getState().setMode('form');
    useStore.getState().open(projectFromTemplate(template));
  });
  render(<App />);
  return userEvent.setup();
};

describe('workspace', () => {
  it('keeps form editor, visual editor, layers and preview in step', async () => {
    const user = start('business');
    const name = within(screen.getByRole('region', { name: 'Form editor' })).getByDisplayValue('About');
    await user.clear(name);
    await user.type(name, 'Our story');
    expect(within(preview()).getByRole('link', { name: 'Our story' })).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Navigation layers' })).getByText('Our story')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Visual' }));
    expect(within(screen.getByRole('region', { name: 'Visual editor' })).getByRole('button', { name: 'Our story' })).toBeInTheDocument();
  });

  it('undoes typing as one step', async () => {
    const user = start('business');
    await user.type(within(screen.getByRole('region', { name: 'Form editor' })).getByDisplayValue('About'), ' us');
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(within(preview()).getByRole('link', { name: 'About' })).toBeInTheDocument();
  });

  it('never stores an unsafe URL', async () => {
    const user = start('business');
    const url = within(screen.getByRole('region', { name: 'Form editor' })).getByDisplayValue('/about');
    await user.clear(url);
    await user.type(url, 'javascript:alert(1)');
    expect(screen.getByRole('alert')).toHaveTextContent('not allowed');
    expect(JSON.stringify(useStore.getState().project)).not.toContain('javascript:');
  });

  it('confirms before deleting a branch', async () => {
    const user = start('business');
    await user.click(screen.getByRole('button', { name: 'Remove Services' }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent('3 nested items');
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    expect(useStore.getState().project!.tree.map((i) => i.label)).not.toContain('Services');
  });

  it('opens dropdowns, closes them with Escape and does not navigate', async () => {
    const user = start('business');
    const trigger = within(preview()).getByRole('button', { name: 'Services' });
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.click(within(preview()).getByRole('link', { name: /Consulting/ }));
    expect(screen.getByText(/would open \/services\/consulting/)).toBeInTheDocument();
    // In the editor the menu stays open after a click, so edits made beside the preview show up in it.
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('drills into the mobile drawer and restores focus on close', async () => {
    const user = start('shop');
    const menu = within(preview()).getByRole('button', { name: 'Open menu' });
    await user.click(menu);
    const dialog = within(preview()).getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Shop' }));
    await user.click(within(dialog).getByRole('button', { name: 'Kitchen' }));
    expect(within(dialog).getByRole('link', { name: 'Cookware' })).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Back/ }));
    expect(within(dialog).getByRole('link', { name: 'Garden' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(within(preview()).queryByRole('dialog')).not.toBeInTheDocument();
    expect(menu).toHaveFocus();
  });

  it('caps saved variations at the Free limit and leaves content alone', async () => {
    const user = start('saas');
    const content = JSON.stringify(useStore.getState().project!.tree);
    await user.click(screen.getByRole('tab', { name: 'Ideas' }));
    for (let i = 0; i < FREE_VARIATION_LIMIT + 2; i++) act(() => void useStore.getState().saveVariation());
    expect(useStore.getState().project!.variations).toHaveLength(FREE_VARIATION_LIMIT);
    expect(screen.getByRole('button', { name: 'Save current design' })).toBeDisabled();
    expect(JSON.stringify(useStore.getState().project!.tree)).toBe(content);
  });
});

describe('templates', () => {
  it('start with no accessibility errors', () => {
    for (const id of ['business', 'saas', 'docs', 'shop']) {
      expect(runChecks(projectFromTemplate(id)).filter((i) => i.severity === 'error')).toEqual([]);
    }
  });
});

describe('safety limits', () => {
  it('refuses edits that would make the project unloadable', () => {
    start('blank');
    const store = useStore.getState;
    act(() => {
      let parent: string | null = null;
      for (let i = 0; i < 25; i++) {
        store().addItem(parent);
        parent = store().selectedId;
      }
    });
    expect(parseProject(store().project)).toMatchObject({ ok: true });
    expect(store().warnings[0]).toMatch(/Limit reached/);
  });
});
