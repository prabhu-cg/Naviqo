import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

const KEY = 'naviqo-theme';

/** Exactly two app themes, light or dark. Navigation previews keep their own tokens. */
export function ThemeToggle() {
  // Starts false so pre-rendered pages hydrate cleanly, then follows the document.
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains('dark')), []);
  const next = dark ? 'light' : 'dark';
  return (
    <button
      type="button"
      className="btn icon"
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={() => {
        document.documentElement.classList.toggle('dark', !dark);
        try {
          localStorage.setItem(KEY, next);
        } catch {
          /* storage unavailable: the theme still applies for this visit */
        }
        setDark(!dark);
      }}
    >
      {dark ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
    </button>
  );
}
