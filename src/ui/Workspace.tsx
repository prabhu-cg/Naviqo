import { ArrowLeft, Code, Download, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Redo2, Undo2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { downloadProject } from '../persistence/transfer';
import { useStore, type EditorMode } from '../state/store';
import { FormEditor } from './FormEditor';
import { ExportDialog } from './ExportDialog';
import { Inspector } from './Inspector';
import { Menu } from './Menu';
import { LayersPanel } from './LayersPanel';
import { Preview } from './Preview';
import { ThemeToggle } from './theme';
import { VisualEditor } from './VisualEditor';

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** A draggable, keyboard-operable divider. */
function Resizer({ label, axis, value, min, max, invert, onChange }: {
  label: string; axis: 'x' | 'y'; value: number; min: number; max: number; invert?: boolean; onChange(v: number): void;
}) {
  const sign = invert ? -1 : 1;
  function onPointerDown(event: PointerEvent) {
    event.preventDefault();
    const start = axis === 'x' ? event.clientX : event.clientY;
    const move = (e: globalThis.PointerEvent) => onChange(clamp(value + sign * ((axis === 'x' ? e.clientX : e.clientY) - start), min, max));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }
  function onKeyDown(event: KeyboardEvent) {
    const keys = axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    const at = keys.indexOf(event.key);
    if (at < 0) return;
    event.preventDefault();
    onChange(clamp(value + sign * (at === 0 ? -16 : 16), min, max));
  }
  return (
    <div className={`resizer ${axis}`} role="separator" tabIndex={0} aria-label={label}
      aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'} aria-valuenow={value} aria-valuemin={min} aria-valuemax={max}
      onPointerDown={onPointerDown} onKeyDown={onKeyDown} />
  );
}

/** Holds an empty value locally so a project can never be saved without a name. */
function TitleInput({ value, onChange }: { value: string; onChange(v: string): void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <input className="title-input" aria-label="Project name" value={draft} maxLength={120}
      onChange={(e) => {
        setDraft(e.target.value);
        if (e.target.value.trim()) onChange(e.target.value);
      }}
      onBlur={() => setDraft(value)} />
  );
}

const MODES: { id: EditorMode; label: string }[] = [
  { id: 'form', label: 'Form' },
  { id: 'visual', label: 'Visual' },
];

const PANELS_KEY = 'naviqo-panels';

function readPanels(): { left: boolean; right: boolean } {
  try {
    const saved = JSON.parse(localStorage.getItem(PANELS_KEY) ?? 'null');
    return { left: saved?.left !== false, right: saved?.right !== false };
  } catch {
    return { left: true, right: true };
  }
}

const NARROW = '(max-width: 1023px)';

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia?.(NARROW).matches ?? false);
  useEffect(() => {
    const query = window.matchMedia?.(NARROW);
    if (!query) return;
    const update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return narrow;
}

type NarrowView = 'layers' | 'canvas' | 'properties';

function Rail({ side, label, onExpand }: { side: 'left' | 'right'; label: string; onExpand(): void }) {
  const Icon = side === 'left' ? PanelLeftOpen : PanelRightOpen;
  return (
    <div className={`rail ${side}`}>
      <button type="button" className="icon-btn" aria-label={`Expand ${label.toLowerCase()} panel`} title={`${label} ( ${side === 'left' ? '[' : ']'} )`} onClick={onExpand}>
        <Icon size={18} aria-hidden />
      </button>
    </div>
  );
}

export function Workspace() {
  const project = useStore((s) => s.project)!;
  const mode = useStore((s) => s.mode);
  const selectedId = useStore((s) => s.selectedId);
  const canUndo = useStore((s) => s.past.length > 0);
  const canRedo = useStore((s) => s.future.length > 0);
  const saveStatus = useStore((s) => s.saveStatus);
  const { close, setMeta, setMode, undo, redo } = useStore.getState();
  const [left, setLeft] = useState(288);
  const [right, setRight] = useState(328);
  const [editorHeight, setEditorHeight] = useState(() => Math.round(window.innerHeight * 0.4));
  const [panels, setPanels] = useState(readPanels);
  const [full, setFull] = useState(false);
  const [view, setView] = useState<NarrowView>('canvas');
  const [exporting, setExporting] = useState(false);
  const narrow = useNarrow();
  const toggle = (side: 'left' | 'right') => setPanels((p) => ({ ...p, [side]: !p[side] }));
  useEffect(() => {
    try {
      localStorage.setItem(PANELS_KEY, JSON.stringify(panels));
    } catch {
      /* panel layout is a convenience; ignore blocked storage */
    }
  }, [panels]);
  const editorRef = useRef<HTMLDivElement>(null);
  const scroll = useRef<Partial<Record<EditorMode, number>>>({});

  // Keep each editor's scroll position, and make sure the selection stays on screen after switching.
  useLayoutEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.scrollTop = scroll.current[mode] ?? 0;
    if (selectedId) el.querySelector(`[data-item="${selectedId}"]`)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    // Only re-run on mode changes, not on every selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.matches?.('input, textarea, select') || target.closest?.('.modal, .drawer')) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      if (event.key === '[') toggle('left');
      else if (event.key === ']') toggle('right');
      else if (event.key.toLowerCase() === 'f') setFull((value) => !value);
      else if (event.key === 'Escape') setFull(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const showSide = (side: 'left' | 'right') => (narrow ? view === (side === 'left' ? 'layers' : 'properties') : !full && panels[side]);
  const showCentre = !narrow || view === 'canvas';

  return (
    <div className={`workspace ${narrow ? 'is-narrow' : ''}`}>
      {!full && (
        <header className="topbar">
          <div className="row">
            <button type="button" className="btn ghost" onClick={close}><ArrowLeft size={16} aria-hidden /> Projects</button>
            <TitleInput value={project.name} onChange={(name) => setMeta({ name })} />
            {saveStatus === 'failed' && (
              <span className="save failed" role="alert">Not saved: storage is full or blocked. Export JSON now.</span>
            )}
          </div>
          <div className="segmented" role="group" aria-label="Editing mode">
            {MODES.map((m) => (
              <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => {
                if (editorRef.current) scroll.current[mode] = editorRef.current.scrollTop;
                setMode(m.id);
              }}>{m.label}</button>
            ))}
          </div>
          <div className="row">
            <button type="button" className="icon-btn" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={undo}><Undo2 size={18} aria-hidden /></button>
            <button type="button" className="icon-btn" aria-label="Redo" title="Redo" disabled={!canRedo} onClick={redo}><Redo2 size={18} aria-hidden /></button>
            <ThemeToggle />
            <Menu label="Export" trigger={{ text: 'Export', icon: Download, className: 'export' }} items={[
              { label: 'Export code', icon: Code, run: () => setExporting(true) },
              { label: 'Export JSON', icon: Download, run: () => downloadProject(project) },
            ]} />
          </div>
        </header>
      )}
      {narrow && !full && (
        <div className="view-switch">
          <div className="segmented" role="group" aria-label="Visible panel">
            {(['layers', 'canvas', 'properties'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{v[0].toUpperCase() + v.slice(1)}</button>
            ))}
          </div>
        </div>
      )}
      <div className="panels">
        {showSide('left') ? (
          <>
            <section className="side left" style={{ width: left }} aria-label="Navigation layers">
              {!narrow && (
                <button type="button" className="icon-btn collapse" aria-label="Collapse layers panel" title="Collapse ( [ )" onClick={() => toggle('left')}>
                  <PanelLeftClose size={18} aria-hidden />
                </button>
              )}
              <LayersPanel />
              <p className={`side-status ${saveStatus}`} role={saveStatus === 'saved' ? 'status' : undefined}>
                {saveStatus === 'saved' ? 'Saved in this browser' : 'Not saved: storage is full or blocked.'}
              </p>
            </section>
            <Resizer label="Resize layers panel" axis="x" value={left} min={240} max={460} onChange={setLeft} />
          </>
        ) : !narrow && !full && <Rail side="left" label="Layers" onExpand={() => toggle('left')} />}
        {showCentre && (
          <main className="centre">
            {!full && (
              <>
                <div ref={editorRef} className="editor" style={{ height: editorHeight }}>
                  {mode === 'form' ? <FormEditor /> : <VisualEditor />}
                </div>
                <Resizer label="Resize editor" axis="y" value={editorHeight} min={140} max={900} onChange={setEditorHeight} />
              </>
            )}
            <Preview full={full} onToggleFull={narrow ? undefined : () => setFull(!full)} />
          </main>
        )}
        {showSide('right') ? (
          <>
            <Resizer label="Resize properties panel" axis="x" value={right} min={280} max={520} invert onChange={setRight} />
            <section className="side right" style={{ width: right }} aria-label="Properties">
              <div className="side-head">
                <h2>Properties</h2>
                {!narrow && (
                  <button type="button" className="icon-btn" aria-label="Collapse properties panel" title="Collapse ( ] )" onClick={() => toggle('right')}>
                    <PanelRightClose size={18} aria-hidden />
                  </button>
                )}
              </div>
              <Inspector />
            </section>
          </>
        ) : !narrow && !full && <Rail side="right" label="Properties" onExpand={() => toggle('right')} />}
      </div>
      {exporting && <ExportDialog onClose={() => setExporting(false)} />}
    </div>
  );
}
