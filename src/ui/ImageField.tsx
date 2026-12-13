import { ImagePlus, Trash2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { dataUrlBytes, processImage } from '../media/image';
import { isDataImage } from '../model/url';
import { Field, UrlInput } from './common';

/** An image by address or by upload. Uploads are resized and kept in the project; nothing leaves the browser. */
export function ImageField({ label, value, onChange, hint }: { label: string; value: string; onChange(value: string): void; hint?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const messageId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const uploaded = isDataImage(value);

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError('');
    const result = await processImage(file);
    setBusy(false);
    if (input.current) input.current.value = '';
    if (result.ok) onChange(result.dataUrl);
    else setError(result.error);
  }

  return (
    <div className="image-field">
      <Field label={label} hint={hint ? <p className="hint">{hint}</p> : undefined}>
        {(f) =>
          uploaded ? (
            <p id={f} className="uploaded">Uploaded image · {Math.round(dataUrlBytes(value) / 1024)} KB, stored in this project</p>
          ) : (
            <UrlInput id={f} isImage value={value} placeholder="https://…" onChange={onChange} />
          )
        }
      </Field>
      {value && (
        <div className="image-preview">
          <img src={value} alt="" referrerPolicy="no-referrer" onError={() => setError('That image could not be loaded.')} />
          <span className="muted small-text">Preview</span>
        </div>
      )}
      <div className="row wrap">
        <button type="button" className="btn small" disabled={busy} onClick={() => input.current?.click()}>
          <ImagePlus size={14} aria-hidden /> {busy ? 'Processing…' : value ? 'Replace with upload' : 'Upload image'}
        </button>
        {value && <button type="button" className="btn small" onClick={() => { setError(''); onChange(''); }}><Trash2 size={14} aria-hidden /> Remove image</button>}
      </div>
      <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif" aria-label={`${label}: choose a file`}
        data-testid="image-upload" onChange={(e) => void pick(e.target.files?.[0])} aria-describedby={error ? messageId : undefined} />
      {error && <p id={messageId} className="hint error" role="alert">{error}</p>}
    </div>
  );
}
