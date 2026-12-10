import { ArrowLeft, Download, PanelLeft, PanelRight, Redo2, Undo2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { downloadProject } from '../persistence/transfer';
import { useStore, type EditorMode } from '../state/store';
import { FormEditor } from './FormEditor';
import { Inspector } from './Inspector';
import { LayersPanel } from './LayersPanel';
import { Preview } from './Preview';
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
  { id: 'preview', label: 'Preview only' },
];

export function Workspace() {
  const project = useStore((s) => s.project)!;
  const mode = useStore((s) => s.mode);
  const selectedId = useStore((s) => s.selectedId);
  const canUndo = useStore((s) => s.past.length > 0);
  const canRedo = useStore((s) => s.future.length > 0);
  const saveStatus = useStore((s) => s.saveStatus);
  const { close, setMeta, setMode, undo, redo } = useStore.getState();
  const [left, setLeft] = useState(280);
  const [right, setRight] = useState(320);
  const [editorHeight, setEditorHeight] = useState(() => Math.round(window.innerHeight * 0.4));
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const editorRef = useRef<HTMLDivElement>(null);
  const scroll = useRef<Partial<Record<EditorMode, number>>>({});

  // Keep each editor's scroll position, and make sure the selection stays on screen after switching.
  useLayoutEffect(() => {
    const el = editorRef.current;
    if (!el || mode === 'preview') return;
    el.scrollTop = scroll.current[mode] ?? 0;
    if (selectedId) el.querySelector(`[data-item="${selectedId}"]`)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    // Only re-run on mode changes, not on every selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return;
      const target = event.target as HTMLElement;
      if (target.matches('input, textarea, select')) return;
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  return (
    <div className="workspace">
      <header className="topbar">
        <div className="row">
          <button type="button" className="btn ghost" onClick={close}><ArrowLeft size={16} aria-hidden /> Projects</button>
          <TitleInput value={project.name} onChange={(name) => setMeta({ name })} />
          <span className={`save ${saveStatus}`} role="status">
            {saveStatus === 'saved' ? 'Saved in this browser' : 'Not saved: storage is full or blocked. Export JSON now.'}
          </span>
        </div>
        <div className="segmented" role="group" aria-label="Editing mode">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => {
              if (mode !== 'preview' && editorRef.current) scroll.current[mode] = editorRef.current.scrollTop;
              setMode(m.id);
            }}>{m.label}</button>
          ))}
        </div>
        <div className="row">
          <button type="button" className="icon-btn" aria-label="Undo" disabled={!canUndo} onClick={undo}><Undo2 size={18} aria-hidden /></button>
          <button type="button" className="icon-btn" aria-label="Redo" disabled={!canRedo} onClick={redo}><Redo2 size={18} aria-hidden /></button>
          <button type="button" className="icon-btn" aria-label="Toggle layers panel" aria-pressed={showLeft} onClick={() => setShowLeft(!showLeft)}><PanelLeft size={18} aria-hidden /></button>
          <button type="button" className="icon-btn" aria-label="Toggle properties panel" aria-pressed={showRight} onClick={() => setShowRight(!showRight)}><PanelRight size={18} aria-hidden /></button>
          <button type="button" className="btn" onClick={() => downloadProject(project)}><Download size={16} aria-hidden /> Export JSON</button>
        </div>
      </header>
      <div className="panels">
        {showLeft && (
          <>
            <section className="side" style={{ width: left }} aria-label="Navigation layers"><LayersPanel /></section>
            <Resizer label="Resize layers panel" axis="x" value={left} min={220} max={460} onChange={setLeft} />
          </>
        )}
        <main className="centre">
          {mode !== 'preview' && (
            <>
              <div ref={editorRef} className="editor" style={{ height: editorHeight }}>
                {mode === 'form' ? <FormEditor /> : <VisualEditor />}
              </div>
              <Resizer label="Resize editor" axis="y" value={editorHeight} min={140} max={900} onChange={setEditorHeight} />
            </>
          )}
          <Preview />
        </main>
        {showRight && (
          <>
            <Resizer label="Resize properties panel" axis="x" value={right} min={260} max={520} invert onChange={setRight} />
            <section className="side" style={{ width: right }} aria-label="Properties"><Inspector /></section>
          </>
        )}
      </div>
    </div>
  );
}
