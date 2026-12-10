/** Small line diagrams. `currentColor` is ink; amber marks the part being described. */
import type { Pattern } from '../../model/types';

const bar = (x: number, y: number, w: number, accent = false, h = 8) => (
  <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx={h / 2} className={accent ? 'hi' : 'lo'} />
);

export function PatternSketch({ pattern }: { pattern: Pattern }) {
  return (
    <svg className="sketch" viewBox="0 0 240 140" aria-hidden="true">
      <rect x="1" y="1" width="238" height="138" rx="12" className="frame" />
      {pattern === 'horizontal' && [
        bar(16, 16, 36), bar(92, 16, 28), bar(128, 16, 28, true), bar(164, 16, 28), bar(200, 16, 24),
        <rect key="p" x="118" y="34" width="76" height="62" rx="8" className="panel" />,
        bar(128, 46, 52, true), bar(128, 62, 44), bar(128, 78, 56),
      ]}
      {pattern === 'mega' && [
        bar(16, 16, 36), bar(76, 16, 30, true), bar(114, 16, 30), bar(152, 16, 30),
        <rect key="p" x="1" y="34" width="238" height="90" className="panel" />,
        bar(24, 46, 34, true), bar(24, 64, 46), bar(24, 80, 40), bar(24, 96, 44),
        bar(88, 46, 34, true), bar(88, 64, 40), bar(88, 80, 46), bar(88, 96, 36),
        <rect key="f" x="152" y="46" width="64" height="64" rx="6" className="feature" />,
      ]}
      {pattern === 'sidebar' && [
        <path key="d" d="M84 1V139" className="frame" />,
        bar(14, 18, 52), bar(14, 38, 44, true), bar(26, 54, 40), bar(26, 70, 46, true), bar(38, 86, 32), bar(14, 106, 50),
        bar(100, 22, 70, false, 12), bar(100, 48, 120), bar(100, 64, 108), bar(100, 80, 116),
      ]}
      {pattern === 'mobile' && [
        <rect key="ph" x="76" y="10" width="88" height="130" rx="14" className="panel" />,
        bar(88, 22, 28), bar(138, 22, 14, true), bar(88, 44, 56), bar(88, 62, 48, true), bar(100, 78, 44), bar(100, 94, 40), bar(88, 112, 52),
      ]}
    </svg>
  );
}

const GLYPHS = {
  crowd: 'M6 12h36M6 20h36M6 28h36M6 36h36',
  tangle: 'M8 10L40 38M40 10L8 38M8 24h32',
  columns: 'M6 10h36v28H6zM12 18h10M12 26h14M12 32h8',
  phone: 'M15 6h18v36H15zM21 36h6',
  split: 'M8 24h12M20 24l10-12h10M20 24l10 12h10',
  gap: 'M6 24h12M30 24h12M18 16v16M30 16v16',
};

export function Glyph({ kind }: { kind: keyof typeof GLYPHS }) {
  return (
    <svg className="glyph" viewBox="0 0 48 48" aria-hidden="true">
      <path d={GLYPHS[kind]} />
    </svg>
  );
}

/** The four steps as one growing tree: root, branches, alternatives, devices. */
export function StepSketch({ step }: { step: number }) {
  return (
    <svg className="step-sketch" viewBox="0 0 200 100" aria-hidden="true">
      {step === 0 && <><path d="M40 50H100" /><circle cx="40" cy="50" r="9" className="hi" /><circle cx="100" cy="50" r="7" /><path d="M126 50h28M140 36v28" /></>}
      {step === 1 && <><path d="M30 50H70M70 50V18H130M70 50H130M70 50V82H130" /><circle cx="30" cy="50" r="9" className="hi" /><circle cx="130" cy="18" r="7" /><circle cx="130" cy="50" r="7" /><circle cx="130" cy="82" r="7" /></>}
      {step === 2 && <><path d="M16 14h72v32H16zM112 14h72v32h-72zM16 62h72v28H16z" /><path d="M24 24h56M120 24h20v14h-20zM148 24h28M24 72h14M24 80h30" /><path d="M112 62h72v28h-72z" className="hi-line" /></>}
      {step === 3 && <><path d="M12 16h102v62H12zM126 28h36v50h-36zM172 42h18v36h-18z" /><path d="M6 88h188" /><circle cx="63" cy="47" r="9" className="hi" /></>}
    </svg>
  );
}
