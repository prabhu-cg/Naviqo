import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { LinkType } from '../model/types';
import { checkUrl, hasSafeScheme, isDataImage } from '../model/url';
import { InfoTip } from './InfoTip';

/** `help` adds an info button beside the label. `about` names it when the label carries a changing value. */
export function Field({ label, hint, help, about = label, children }: {
  label: string; hint?: ReactNode; help?: string; about?: string; children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="field">
      {help ? <div className="label-row"><label htmlFor={id}>{label}</label><InfoTip about={about} text={help} /></div> : <label htmlFor={id}>{label}</label>}
      {children(id)}
      {hint}
    </div>
  );
}

export function Toggle({ label, checked, onChange, help, disabled }: {
  label: string; checked: boolean; onChange(value: boolean): void; help?: string; disabled?: boolean;
}) {
  const toggle = (
    <label className="toggle">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
  return help ? <div className="label-row">{toggle}<InfoTip about={label} text={help} /></div> : toggle;
}

/**
 * A URL input that never writes an unsafe value to the model: the typed text is
 * held locally with an error until it is safe.
 */
export function UrlInput({
  id, value, linkType = 'custom', onChange, placeholder, isImage = false,
}: {
  id: string; value: string; linkType?: LinkType; onChange(value: string): void; placeholder?: string; isImage?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const safe = (v: string) => hasSafeScheme(v) && (!isImage || !/^\s*(mailto|tel):/i.test(v));
  const check = checkUrl(draft, linkType);
  const blocked = !safe(draft);
  const show = blocked || check.level === 'warning';
  return (
    <>
      <input
        id={id}
        type="text"
        inputMode="url"
        maxLength={2000}
        spellCheck={false}
        value={draft}
        placeholder={placeholder}
        aria-invalid={blocked}
        aria-describedby={show ? `${id}-msg` : undefined}
        onChange={(e) => {
          setDraft(e.target.value);
          if (safe(e.target.value)) onChange(e.target.value);
        }}
        onBlur={() => setDraft(value)}
      />
      {show && (
        <p id={`${id}-msg`} className={`hint ${blocked ? 'error' : 'warning'}`} role={blocked ? 'alert' : undefined}>
          {blocked && isImage && hasSafeScheme(draft) ? 'Images must use http(s) or a relative path.' : check.message}
        </p>
      )}
    </>
  );
}

export function Modal({ label, role = 'dialog', onClose, children, wide, drawer }: {
  label: string; role?: 'dialog' | 'alertdialog'; onClose(): void; children: ReactNode; wide?: boolean; drawer?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    // If focus is lost (for example the focused control was replaced), Escape should still close the dialog.
    const onDocumentKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (document.activeElement === document.body || document.activeElement === null)) onCloseRef.current();
    };
    document.addEventListener('keydown', onDocumentKey);
    return () => {
      document.removeEventListener('keydown', onDocumentKey);
      opener?.focus?.();
    };
  }, []);
  return (
    <div className={`modal-backdrop ${drawer ? 'for-drawer' : ''}`} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        className={drawer ? 'drawer' : `modal ${wide ? 'wide' : ''}`}
        role={role}
        aria-modal="true"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            onClose();
          } else if (e.key === 'Tab') {
            const nodes = Array.from(ref.current!.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([hidden]), select, textarea'));
            const edge = e.shiftKey ? nodes[0] : nodes[nodes.length - 1];
            if (document.activeElement === edge) {
              e.preventDefault();
              (e.shiftKey ? nodes[nodes.length - 1] : nodes[0]).focus();
            }
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel }: {
  title: string; body: string; confirmLabel: string; onConfirm(): void; onCancel(): void;
}) {
  return (
    <Modal label={title} role="alertdialog" onClose={onCancel}>
      <h2>{title}</h2>
      <p>{body}</p>
      <div className="row end">
        <button type="button" className="btn" data-autofocus onClick={onCancel}>Cancel</button>
        <button type="button" className="btn danger" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

/** A labelled slider with a live value. `unit` is appended to the value shown. */
export function Range({ label, value, min, max, step = 1, unit = '', help, onChange }: {
  help?: string; label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange(value: number): void;
}) {
  return (
    <Field label={`${label}: ${Number.isInteger(step) ? value : value.toFixed(2)}${unit}`} help={help} about={label}>
      {(f) => <input id={f} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />}
    </Field>
  );
}

/** A colour that may be left on "auto" (an empty string), in which case it follows the accent. */
export function ColourField({ label, value, fallback, onChange, auto = false }: {
  label: string; value: string; fallback: string; onChange(value: string): void; auto?: boolean;
}) {
  return (
    <Field label={label}>
      {(f) => (
        <div className="colour-row">
          <input id={f} type="color" value={value || fallback} onChange={(e) => onChange(e.target.value)} />
          {auto && (
            <button type="button" className="btn small" disabled={!value} onClick={() => onChange('')} aria-label={`Set ${label.toLowerCase()} to automatic`}>
              {value ? 'Auto' : 'Auto'}
            </button>
          )}
        </div>
      )}
    </Field>
  );
}

/** A collapsible group of controls. Open state is local; every control inside is reachable by keyboard. */
export function Section({ title, defaultOpen = false, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details className="section" open={defaultOpen || undefined}>
      <summary>{title}<ChevronDown size={16} aria-hidden /></summary>
      <div className="stack-gap">{children}</div>
    </details>
  );
}

export const isUploaded = isDataImage;
