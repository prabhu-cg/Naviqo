import { Copy, Download, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { hasFeature, isProPreview } from '../config/entitlements';
import { CSS_APPROACHES, DEFAULT_EXPORT_OPTIONS, EXPORT_FORMAT_LABELS, EXPORT_FORMATS, ICON_STRATEGIES, type ExportOptions, type ExportResult } from '../export/types';
import { saveFile } from '../persistence/transfer';
import { useStore } from '../state/store';
import { Field, Modal } from './common';

type Generator = typeof import('../export');
const PREVIEW_LIMIT = 60_000;

const CSS_LABELS = { variables: 'CSS variables (easy to retheme)', static: 'Fixed values (no variables)' } as const;
const ICON_LABELS = { 'inline-svg': 'Embed the icons used (SVG)', none: 'No icons' } as const;

function ProTag() {
  return isProPreview('codeExport') ? <span className="pro-tag" title="Pro feature, open to everyone while Pro is in preview">Pro preview</span> : null;
}

export function ExportDialog({ onClose }: { onClose(): void }) {
  const project = useStore((s) => s.project)!;
  const [generator, setGenerator] = useState<Generator | null>(null);
  const [failed, setFailed] = useState(false);
  const [options, setOptions] = useState<ExportOptions>({ ...DEFAULT_EXPORT_OPTIONS, variationId: project.activeVariationId });
  const [picked, setPicked] = useState('');
  const [copied, setCopied] = useState(false);
  const allowed = hasFeature('codeExport');

  useEffect(() => {
    let live = true;
    import('../export').then((m) => live && setGenerator(m), () => live && setFailed(true));
    return () => { live = false; };
  }, []);

  const result: ExportResult | null = useMemo(() => {
    if (!generator || !allowed) return null;
    try {
      return generator.generateExport(project, options);
    } catch {
      return null;
    }
  }, [generator, project, options, allowed]);

  const errors = result?.issues.filter((i) => i.severity === 'error') ?? [];
  const warnings = result?.issues.filter((i) => i.severity === 'warning') ?? [];
  const file = result?.files.find((f) => f.path === picked) ?? result?.files[0];
  const set = (patch: Partial<ExportOptions>) => { setOptions({ ...options, ...patch }); setCopied(false); };
  const text = file && typeof file.content === 'string' ? file.content : null;

  function download() {
    if (!generator || !result || errors.length) return;
    saveFile(generator.zipExport(result) as Uint8Array<ArrayBuffer>, `${result.folder}.zip`, 'application/zip');
  }

  async function copy() {
    if (text === null) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal label="Export code" wide onClose={onClose}>
      <header className="row between">
        <h2>Export code <ProTag /></h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X size={18} aria-hidden /></button>
      </header>
      {!allowed ? (
        <p className="notice">Code export is a Pro feature.</p>
      ) : failed ? (
        <p className="notice error" role="alert">The export tools could not be loaded. Check your connection and try again.</p>
      ) : (
        <div className="export-grid">
          <div className="stack-gap">
            <fieldset>
              <legend>Format</legend>
              <div className="choices">
                {EXPORT_FORMATS.map((f) => (
                  <label key={f} className={`choice ${options.format === f ? 'is-picked' : ''}`}>
                    <input type="radio" name="export-format" checked={options.format === f} onChange={() => set({ format: f })} />
                    <span><strong>{EXPORT_FORMAT_LABELS[f]}</strong></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Design to export">
              {(id) => (
                <select id={id} value={options.variationId ?? ''} onChange={(e) => set({ variationId: e.target.value || null })}>
                  <option value="">Current design</option>
                  {project.variations.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              )}
            </Field>
            <fieldset>
              <legend>Include</legend>
              <label className="check"><input type="checkbox" checked={options.desktop} onChange={(e) => set({ desktop: e.target.checked })} /> Wide screens (tablet and desktop)</label>
              <label className="check"><input type="checkbox" checked={options.mobile} onChange={(e) => set({ mobile: e.target.checked })} /> Phones</label>
            </fieldset>
            <Field label="Styles">
              {(id) => (
                <select id={id} value={options.css} onChange={(e) => set({ css: e.target.value as ExportOptions['css'] })}>
                  {CSS_APPROACHES.map((c) => <option key={c} value={c}>{CSS_LABELS[c]}</option>)}
                </select>
              )}
            </Field>
            <Field label="Icons">
              {(id) => (
                <select id={id} value={options.icons} onChange={(e) => set({ icons: e.target.value as ExportOptions['icons'] })}>
                  {ICON_STRATEGIES.map((c) => <option key={c} value={c}>{ICON_LABELS[c]}</option>)}
                </select>
              )}
            </Field>
            {options.format !== 'json' && (
              <p className="hint">Fonts are not bundled. The README says which font family the styles use.</p>
            )}
          </div>

          <div className="stack-gap export-preview">
            {!result ? <p className="hint" role="status">Preparing…</p> : (
              <>
                <div role="status" aria-live="polite" className="stack-gap">
                  {errors.length === 0 ? (
                    <p className="notice ok">Checked: {result.files.length} files, ready to download.</p>
                  ) : (
                    <ul className="notice error issue-list">{errors.map((e, i) => <li key={i}>{e.file && <code>{e.file}</code>} {e.message}</li>)}</ul>
                  )}
                  {warnings.length > 0 && (
                    <ul className="notice issue-list">{warnings.map((w, i) => <li key={i}>{w.file && <code>{w.file}</code>} {w.message}</li>)}</ul>
                  )}
                </div>
                {result.files.length > 0 && (
                  <div className="file-view">
                    <ul className="file-list" aria-label="Files">
                      {result.files.map((f) => (
                        <li key={f.path}>
                          <button type="button" aria-pressed={file?.path === f.path} onClick={() => { setPicked(f.path); setCopied(false); }}>{f.path}</button>
                        </li>
                      ))}
                    </ul>
                    <div className="code-wrap">
                      {text !== null ? (
                        <pre className="code-preview" tabIndex={0} aria-label={`Contents of ${file!.path}`}><code>{text.length > PREVIEW_LIMIT ? `${text.slice(0, PREVIEW_LIMIT)}\n\n… (${text.length - PREVIEW_LIMIT} more characters in the download)` : text}</code></pre>
                      ) : (
                        <p className="hint">{file ? `Binary file, ${(file.content as Uint8Array).length} bytes. It is included in the download.` : ''}</p>
                      )}
                      {text !== null && (
                        <button type="button" className="btn small" onClick={copy}><Copy size={14} aria-hidden /> {copied ? 'Copied' : 'Copy file'}</button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
      <div className="row end">
        <button type="button" className="btn" onClick={onClose}>Close</button>
        <button type="button" className="btn primary" disabled={!result || errors.length > 0 || result.files.length === 0} onClick={download}>
          <Download size={16} aria-hidden /> Download ZIP
        </button>
      </div>
    </Modal>
  );
}
