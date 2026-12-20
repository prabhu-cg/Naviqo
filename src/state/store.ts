/** One store, one project model: every editor and the preview read and write through here. */
import { create } from 'zustand';
import { variationLimit } from '../config/entitlements';
import { createItem, newId } from '../model/factory';
import { LIMIT_MESSAGE, LIMITS } from '../model/schema';
import { ancestorIds, duplicateItem, findEntry, flatten, indent, insertItem, maxDepth, moveDown, moveItem, moveUp, outdent, removeItem, updateItem } from '../model/tree';
import { resolveViewport } from '../model/responsive';
import type { Banner, Breakpoints, Cta, DesignTokens, LayoutSettings, MegaSettings, NavItem, Project, ThemeId, Variation, Viewport } from '../model/types';
import { applyPresetTo, findPreset } from '../theme/presets';
import { addRestorePoint, loadLibrary, saveProject, deleteProject as removeStored, setLastProject } from '../persistence/storage';
import type { Recommendation } from '../recommend/engine';
import { applyTokens, type TokenSet } from '../design/tokens';
import { autoSnapshot } from '../history/versions';

export type EditorMode = 'form' | 'visual' | 'preview';
export type SaveStatus = 'saved' | 'failed';

const HISTORY_LIMIT = 100;
const COALESCE_MS = 1200;

interface State {
  projects: Project[];
  warnings: string[];
  project: Project | null;
  selectedId: string | null;
  collapsed: ReadonlySet<string>;
  mode: EditorMode;
  viewport: Viewport;
  /** A custom preview width in px. `null` means one of the three device presets. */
  previewWidth: number | null;
  past: Project[];
  future: Project[];
  saveStatus: SaveStatus;
  pendingDeleteId: string | null;

  init(): void;
  open(project: Project): void;
  close(): void;
  removeProject(id: string): void;
  dismissWarnings(): void;

  select(id: string | null): void;
  toggleCollapsed(id: string): void;
  setAllCollapsed(collapsed: boolean): void;
  setMode(mode: EditorMode): void;
  setViewport(viewport: Viewport): void;
  setPreviewWidth(width: number | null): void;

  addItem(parentId: string | null, index?: number): void;
  addSibling(id: string): void;
  patchItem(id: string, patch: Partial<Omit<NavItem, 'id' | 'children'>>): void;
  move(id: string, parentId: string | null, index: number): void;
  shift(id: string, direction: 'up' | 'down' | 'in' | 'out'): void;
  duplicate(id: string): void;
  requestDelete(id: string | null): void;
  confirmDelete(): void;

  setMeta(patch: Partial<Pick<Project, 'name' | 'description' | 'pattern' | 'tags'>>): void;
  /** Copies a project (not opened). Returns the new project's ID. */
  duplicateProject(id: string): string | null;
  archiveProject(id: string, archived: boolean): void;
  /** Applies a design token file's look to the open project. Navigation content is untouched. */
  applyDesignTokens(set: TokenSet): void;
  /** Replaces the open project's content with a restored version, as one undoable step. */
  restoreProject(project: Project): void;
  setTheme(themeId: ThemeId): void;
  setToken<K extends keyof DesignTokens>(key: K, value: DesignTokens[K]): void;
  setLayout(patch: Partial<LayoutSettings>): void;
  setCta(patch: Partial<Cta>): void;
  setMega(patch: Partial<MegaSettings>): void;
  setBanner(patch: Partial<Banner>): void;
  setColumnWidth(column: number, weight: number): void;
  placeGroup(id: string, column: number | null): void;
  setBreakpoints(patch: Partial<Breakpoints>): void;
  setTokens(patch: Partial<DesignTokens>): void;
  resetTokens(keys: (keyof DesignTokens)[]): void;
  applyPreset(id: string): void;
  saveVariationFromPreset(id: string): boolean;
  /** Adds projects without opening them. With `replace`, a stored project with the same ID is replaced after a restore point is kept. */
  addProjects(projects: Project[], options?: { replace?: boolean }): { added: number; replaced: number };

  saveVariation(name?: string): boolean;
  saveRecommendation(recommendation: Recommendation, label: string): boolean;
  applyRecommendation(recommendation: Recommendation): void;
  applyVariation(id: string): void;
  renameVariation(id: string, name: string): void;
  removeVariation(id: string): void;

  undo(): void;
  redo(): void;
}

let lastKey = '';
let lastAt = 0;

export const useStore = create<State>()((set, get) => {
  /** Apply a change to the project, record history and autosave. Same `key` in quick succession = one undo step. */
  function commit(change: (p: Project) => Project, key = '') {
    const { project, past } = get();
    if (!project) return;
    const changed = change(project);
    if (changed === project) return;
    const next = { ...changed, updatedAt: new Date().toISOString() };
    const now = Date.now();
    const merge = key !== '' && key === lastKey && now - lastAt < COALESCE_MS;
    lastKey = key;
    lastAt = now;
    set({ project: next, past: merge ? past : [...past, project].slice(-HISTORY_LIMIT), future: [] });
    persist(next);
  }

  function persist(project: Project) {
    const ok = saveProject(project);
    set((s) => ({
      saveStatus: ok ? 'saved' : 'failed',
      projects: s.projects.some((p) => p.id === project.id)
        ? s.projects.map((p) => (p.id === project.id ? project : p))
        : [...s.projects, project],
    }));
  }

  const withTree = (change: (tree: NavItem[]) => NavItem[], key = '') =>
    commit((p) => {
      const tree = change(p.tree);
      if (tree === p.tree) return p;
      // Never create something the loader would later refuse to open.
      if (maxDepth(tree) > LIMITS.depth || flatten(tree).length > LIMITS.items) {
        set({ warnings: [LIMIT_MESSAGE] });
        return p;
      }
      return { ...p, tree };
    }, key);

  const reveal = (id: string) => {
    const { project, collapsed } = get();
    if (!project) return;
    const next = new Set(collapsed);
    ancestorIds(project.tree, id).forEach((a) => next.delete(a));
    set({ selectedId: id, collapsed: next });
  };

  const addVariation = (partial: Omit<Variation, 'id' | 'createdAt'>) => {
    const project = get().project;
    if (!project || project.variations.length >= variationLimit()) return false;
    const variation: Variation = { ...structuredClone(partial), id: newId('variation'), createdAt: new Date().toISOString() };
    commit((p) => ({
      ...p,
      variations: [...p.variations, variation],
      activeVariationId: variation.source === 'manual' ? variation.id : p.activeVariationId,
    }));
    return true;
  };

  /** Presentation edits detach the project from the saved variation it was applied from. */
  const restyle = (change: (p: Project) => Project, key = '') => commit((p) => ({ ...change(p), activeVariationId: null }), key);

  const fresh = { selectedId: null, collapsed: new Set<string>(), past: [], future: [], pendingDeleteId: null };

  return {
    projects: [],
    warnings: [],
    project: null,
    ...fresh,
    mode: 'form',
    viewport: 'desktop',
    previewWidth: null,
    saveStatus: 'saved',

    init() {
      const library = loadLibrary();
      const recent = library.projects.find((p) => p.id === library.lastProjectId) ?? null;
      set({ ...fresh, projects: library.projects, warnings: library.warnings, project: recent });
    },
    open(project) {
      lastKey = '';
      set({ ...fresh, project, previewWidth: null, viewport: project.pattern === 'mobile' ? 'mobile' : 'desktop' });
      persist(project);
    },
    close() {
      const open = get().project;
      if (open) autoSnapshot(open);
      setLastProject(null);
      set({ ...fresh, project: null });
    },
    removeProject(id) {
      removeStored(id);
      set((s) => ({ projects: s.projects.filter((p) => p.id !== id), project: s.project?.id === id ? null : s.project }));
    },
    dismissWarnings: () => set({ warnings: [] }),

    select: (id) => (id ? reveal(id) : set({ selectedId: null })),
    toggleCollapsed(id) {
      const next = new Set(get().collapsed);
      if (!next.delete(id)) next.add(id);
      set({ collapsed: next });
    },
    setAllCollapsed(value) {
      const ids = new Set<string>();
      const walk = (items: NavItem[]) => items.forEach((i) => (i.children.length && ids.add(i.id), walk(i.children)));
      if (value) walk(get().project?.tree ?? []);
      set({ collapsed: ids });
    },
    setMode: (mode) => set({ mode }),
    setViewport: (viewport) => set({ viewport, previewWidth: null }),
    setPreviewWidth(width) {
      const project = get().project;
      if (width === null || !project) return set({ previewWidth: null });
      set({ previewWidth: width, viewport: resolveViewport(width, project.layout.breakpoints) });
    },

    addItem(parentId, index) {
      const item = createItem();
      withTree((tree) => {
        const next = insertItem(tree, parentId, item, index);
        // A parent gaining its first child becomes something that can be opened.
        const parent = parentId ? findEntry(next, parentId)?.item : null;
        return parent && parent.children.length === 1 && parent.behaviour === 'link'
          ? updateItem(next, parent.id, { behaviour: 'dropdown' })
          : next;
      });
      reveal(item.id);
    },
    addSibling(id) {
      const entry = findEntry(get().project?.tree ?? [], id);
      if (entry) get().addItem(entry.parentId, entry.index + 1);
    },
    patchItem: (id, patch) => withTree((tree) => updateItem(tree, id, patch), `item:${id}:${Object.keys(patch).join()}`),
    move(id, parentId, index) {
      withTree((tree) => {
        const entry = findEntry(tree, id);
        return entry && entry.parentId === parentId && entry.index === index ? tree : moveItem(tree, id, parentId, index);
      });
      reveal(id);
    },
    shift(id, direction) {
      const op = { up: moveUp, down: moveDown, in: indent, out: outdent }[direction];
      withTree((tree) => op(tree, id));
      reveal(id);
    },
    duplicate(id) {
      let copy: string | null = null;
      withTree((tree) => {
        const result = duplicateItem(tree, id);
        copy = result.newId;
        return result.tree;
      });
      if (copy) reveal(copy);
    },
    requestDelete: (pendingDeleteId) => set({ pendingDeleteId }),
    confirmDelete() {
      const { pendingDeleteId, selectedId, project } = get();
      if (!pendingDeleteId || !project) return;
      const gone = selectedId && (selectedId === pendingDeleteId || ancestorIds(project.tree, selectedId).includes(pendingDeleteId));
      withTree((tree) => removeItem(tree, pendingDeleteId));
      set({ pendingDeleteId: null, ...(gone ? { selectedId: null } : {}) });
    },

    setMeta: (patch) =>
      commit((p) => ({ ...p, ...patch, ...(patch.pattern ? { activeVariationId: null } : {}) }), `meta:${Object.keys(patch).join()}`),
    duplicateProject(id) {
      const source = get().projects.find((p) => p.id === id);
      if (!source) return null;
      const now = new Date().toISOString();
      const copy: Project = { ...structuredClone(source), id: newId('project'), name: `Copy of ${source.name}`.slice(0, 120), archived: false, createdAt: now, updatedAt: now };
      persist(copy);
      setLastProject(get().project?.id ?? null);
      return copy.id;
    },
    archiveProject(id, archived) {
      const source = get().projects.find((p) => p.id === id);
      if (!source || source.archived === archived) return;
      const next = { ...source, archived, updatedAt: new Date().toISOString() };
      persist(next);
      if (get().project?.id === id) set({ project: next });
      else setLastProject(get().project?.id ?? null);
    },
    applyDesignTokens: (tokens) => restyle((p) => applyTokens(p, tokens)),
    restoreProject: (restored) => commit((p) => ({ ...restored, id: p.id, createdAt: p.createdAt })),
    setTheme: (themeId) => restyle((p) => ({ ...p, design: { themeId, overrides: {} } })),
    setToken: (key, value) =>
      restyle((p) => ({ ...p, design: { ...p.design, overrides: { ...p.design.overrides, [key]: value } } }), `token:${key}`),
    setLayout: (patch) => restyle((p) => ({ ...p, layout: { ...p.layout, ...patch } }), `layout:${Object.keys(patch).join()}`),
    setCta: (patch) =>
      restyle((p) => ({ ...p, layout: { ...p.layout, cta: { ...p.layout.cta, ...patch } } }), `cta:${Object.keys(patch).join()}`),

    setMega: (patch) => restyle((p) => ({ ...p, layout: { ...p.layout, mega: { ...p.layout.mega, ...patch } } }), `mega:${Object.keys(patch).join()}`),
    setBanner: (patch) =>
      restyle((p) => ({ ...p, layout: { ...p.layout, mega: { ...p.layout.mega, banner: { ...p.layout.mega.banner, ...patch } } } }), `banner:${Object.keys(patch).join()}`),
    setColumnWidth: (column, weight) =>
      restyle((p) => {
        const widths = [...p.layout.mega.widths] as MegaSettings['widths'];
        widths[column] = Math.min(8, Math.max(1, weight));
        return { ...p, layout: { ...p.layout, mega: { ...p.layout.mega, widths } } };
      }, `mega:width:${column}`),
    placeGroup: (id, column) =>
      restyle((p) => {
        const placement = { ...p.layout.mega.placement };
        if (column === null) delete placement[id];
        else placement[id] = Math.min(4, Math.max(1, column));
        return { ...p, layout: { ...p.layout, mega: { ...p.layout.mega, placement } } };
      }),
    setBreakpoints: (patch) =>
      restyle((p) => {
        const next = { ...p.layout.breakpoints, ...patch };
        // Keep the two breakpoints in order so the layouts never overlap.
        if (next.mobile >= next.tablet) {
          if (patch.mobile !== undefined) next.tablet = next.mobile + 1;
          else next.mobile = next.tablet - 1;
        }
        return { ...p, layout: { ...p.layout, breakpoints: next } };
      }, 'breakpoints'),
    setTokens: (patch) => restyle((p) => ({ ...p, design: { ...p.design, overrides: { ...p.design.overrides, ...patch } } })),
    resetTokens: (keys) =>
      restyle((p) => {
        const overrides = { ...p.design.overrides };
        keys.forEach((k) => delete overrides[k]);
        return { ...p, design: { ...p.design, overrides } };
      }),
    applyPreset(id) {
      const preset = findPreset(id);
      if (!preset) return;
      restyle((p) => ({ ...p, ...applyPresetTo(preset, p.layout) }));
    },
    saveVariationFromPreset(id) {
      const preset = findPreset(id);
      const p = get().project;
      if (!preset || !p) return false;
      return addVariation({ name: preset.name, source: 'manual', pattern: p.pattern, ...applyPresetTo(preset, p.layout) });
    },
    addProjects(incoming, { replace = false } = {}) {
      let added = 0;
      let replaced = 0;
      for (const project of incoming) {
        const existing = get().projects.find((p) => p.id === project.id);
        if (existing && !replace) continue;
        if (existing) {
          addRestorePoint(existing, `Replaced by restore on ${new Date().toLocaleDateString()}`);
          replaced++;
        } else added++;
        persist(project);
        if (get().project?.id === project.id) set({ project });
      }
      return { added, replaced };
    },

    saveVariation(name) {
      const p = get().project;
      if (!p) return false;
      return addVariation({
        name: name?.trim() || `Variation ${p.variations.length + 1}`,
        source: 'manual',
        pattern: p.pattern,
        design: p.design,
        layout: p.layout,
      });
    },
    saveRecommendation(r, label) {
      const p = get().project;
      if (!p) return false;
      return addVariation({ name: label, source: 'recommended', pattern: r.pattern, design: p.design, layout: { ...p.layout, ...r.layout } });
    },
    applyRecommendation: (r) => restyle((p) => ({ ...p, pattern: r.pattern, layout: { ...p.layout, ...r.layout } })),
    applyVariation: (id) =>
      commit((p) => {
        const v = p.variations.find((x) => x.id === id);
        return v ? { ...p, pattern: v.pattern, design: structuredClone(v.design), layout: structuredClone(v.layout), activeVariationId: id } : p;
      }),
    renameVariation: (id, name) =>
      commit((p) => ({ ...p, variations: p.variations.map((v) => (v.id === id ? { ...v, name } : v)) }), `variation:${id}`),
    removeVariation: (id) =>
      commit((p) => ({
        ...p,
        variations: p.variations.filter((v) => v.id !== id),
        activeVariationId: p.activeVariationId === id ? null : p.activeVariationId,
      })),

    undo() {
      const { past, future, project } = get();
      const previous = past.at(-1);
      if (!previous || !project) return;
      lastKey = '';
      set({ project: previous, past: past.slice(0, -1), future: [project, ...future] });
      persist(previous);
    },
    redo() {
      const { past, future, project } = get();
      const [next, ...rest] = future;
      if (!next || !project) return;
      lastKey = '';
      set({ project: next, past: [...past, project], future: rest });
      persist(next);
    },
  };
});

