import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { LinkType } from '../model/types';
import { checkUrl, hasSafeScheme } from '../model/url';

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {hint}
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange(value: boolean): void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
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
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => opener?.focus?.();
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
