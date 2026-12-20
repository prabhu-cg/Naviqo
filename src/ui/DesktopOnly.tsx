import { Check, Copy, MoveHorizontal } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { LogoMark } from './LogoMark';

/** Below this width there is no room for layers, editor and live preview side by side. */
export const MIN_DESKTOP_WIDTH = 1024;
const QUERY = `(min-width: ${MIN_DESKTOP_WIDTH}px)`;

/** Follows the window. Where the browser cannot say (tests), the app is treated as having room. */
function useWindowWidth() {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const read = () => setWidth(window.innerWidth);
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);
  return width;
}

function useHasRoom() {
  const [room, setRoom] = useState(() => window.matchMedia?.(QUERY).matches ?? true);
  useEffect(() => {
    const query = window.matchMedia?.(QUERY);
    if (!query) return;
    const update = () => setRoom(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return room;
}

/** The three panes the editor needs, drawn small: layers, editor over preview, properties. */
function Panes() {
  return (
    <svg className="gate-panes" viewBox="0 0 168 104" role="img" aria-label="Three panels side by side: layers, the editor above a live preview, and properties">
      <rect x="1" y="1" width="166" height="102" rx="9" className="frame" />
      <path d="M1 16h166" className="frame" />
      <circle cx="11" cy="8.5" r="2" className="dot" />
      <circle cx="18" cy="8.5" r="2" className="dot" />
      <circle cx="25" cy="8.5" r="2" className="dot" />
      <rect x="8" y="23" width="40" height="73" rx="5" className="pane" />
      <rect x="54" y="23" width="60" height="32" rx="5" className="pane" />
      <rect x="54" y="61" width="60" height="35" rx="5" className="pane live" />
      <rect x="120" y="23" width="40" height="73" rx="5" className="pane" />
      <path d="M14 33h26M14 41h20M14 49h24M126 33h26M126 41h20" className="line" />
    </svg>
  );
}

export function DesktopOnlyGate() {
  const width = useWindowWidth();
  const [copied, setCopied] = useState(false);
  const address = `${window.location.origin}${window.location.pathname}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className="gate" aria-labelledby="gate-title">
      <div className="gate-inner">
        <LogoMark height={44} />
        <Panes />
        <h1 id="gate-title">Naviqo is built for laptops and desktops</h1>
        <p className="gate-lede">
          Arranging a menu needs your layers, the editor and the live preview side by side, so the app opens on screens at least {MIN_DESKTOP_WIDTH}px wide.
        </p>
        <p className="gate-width">
          <MoveHorizontal size={16} aria-hidden /> This window is {width}px wide. On a computer? Widen the browser window and the app opens by itself.
        </p>
        <div className="gate-actions">
          <button type="button" className="btn primary" onClick={copy}>
            {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? 'Link copied' : 'Copy the link'}
          </button>
          <a className="btn" href={import.meta.env.BASE_URL}>Back to the website</a>
        </div>
        <p className="gate-address" aria-label="Address of the app">{address}</p>
        <p className="gate-note" role="status">
          {copied ? 'Paste it into an email or message to yourself.' : 'Projects are saved in the browser you built them in, so a phone will not show projects made on a computer.'}
        </p>
      </div>
    </main>
  );
}

/** Shows the app on screens wide enough for it, and a clear explanation otherwise. */
export function DesktopOnly({ children }: { children: ReactNode }) {
  return useHasRoom() ? <>{children}</> : <DesktopOnlyGate />;
}
