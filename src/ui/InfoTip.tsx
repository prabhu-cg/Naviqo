import { Info } from 'lucide-react';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';

const WIDTH = 240;
const EDGE = 8;

/**
 * An info button that explains one property. The text shows on hover, focus or click, stays while the pointer is
 * over it and closes with Escape. It is placed on the page itself so the scrolling panel cannot clip it.
 */
export function InfoTip({ about, text }: { about: string; text: string }) {
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const id = useId();
  const open = !!place;

  const stay = () => window.clearTimeout(timer.current);
  const show = () => {
    stay();
    const rect = button.current!.getBoundingClientRect();
    const left = Math.max(EDGE, Math.min(rect.left + rect.width / 2 - WIDTH / 2, window.innerWidth - WIDTH - EDGE));
    const above = rect.bottom > window.innerHeight - 140;
    setPlace({ left, width: WIDTH, ...(above ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }) });
  };
  const hide = () => { stay(); setPlace(null); };
  // A short delay lets the pointer travel from the button onto the text.
  const leave = () => { stay(); timer.current = window.setTimeout(() => setPlace(null), 120); };

  useEffect(() => stay, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      hide();
    };
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', hide, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', hide, true);
    };
  }, [open]);

  return (
    <>
      <button ref={button} type="button" className="info-tip" aria-label={`About ${about.toLowerCase()}`}
        aria-describedby={open ? id : undefined} onClick={show} onFocus={show} onBlur={hide} onPointerEnter={show} onPointerLeave={leave}>
        <Info size={14} aria-hidden />
      </button>
      {place && createPortal(
        <div id={id} role="tooltip" className="tooltip" style={place} onPointerEnter={stay} onPointerLeave={leave}>{text}</div>,
        document.body,
      )}
    </>
  );
}
