import { ArrowRight, Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { APP_URL, asset } from '../content/site';
import { STATUS_LABELS, type Status } from '../content/features';

export function Logo() {
  return (
    <span className="logo">
      <img src={asset('favicon.svg')} alt="" width={32} height={32} />
      <span className="logo-word">Naviqo</span>
    </span>
  );
}

export const StartButton = ({ children = 'Start for Free', large }: { children?: ReactNode; large?: boolean }) => (
  <a className={`btn primary ${large ? 'large' : ''}`} href={APP_URL}>{children}</a>
);

export const MoreLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link className="more" to={to}>{children} <ArrowRight size={16} aria-hidden /></Link>
);

export function Band({ tone = 'paper', children, id, labelledBy, className = '' }: {
  tone?: 'paper' | 'desk' | 'ink'; children: ReactNode; id?: string; labelledBy?: string; className?: string;
}) {
  return (
    <section className={`band ${tone} ${className}`} id={id} aria-labelledby={labelledBy}>
      <div className="wrap">{children}</div>
    </section>
  );
}

export function SectionHead({ id, title, children, level = 2 }: { id: string; title: string; children?: ReactNode; level?: 1 | 2 }) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <header className={level === 1 ? 'head page-head' : 'head'} data-reveal>
      <Heading id={id}>{title}</Heading>
      {children && <div className="lede">{children}</div>}
    </header>
  );
}

export const Bullets = ({ items, check }: { items: string[]; check?: boolean }) => (
  <ul className={check ? 'bullets checks' : 'bullets'}>
    {items.map((item) => (
      <li key={item}>{check && <Check size={16} aria-hidden />}<span>{item}</span></li>
    ))}
  </ul>
);

export const Tag = ({ status, children }: { status: Status; children?: ReactNode }) => (
  <span className={`tag ${status}`}>{children ?? STATUS_LABELS[status]}</span>
);

/** The motif from the mark: routes joining nodes. Decorative. */
export function Routes({ className = '' }: { className?: string }) {
  return (
    <svg className={`routes ${className}`} data-reveal viewBox="0 0 320 200" fill="none" aria-hidden="true">
      <path pathLength={1} d="M20 100H90M90 100V36H170M90 100H170M90 100V164H170M170 36H230V16H300M230 36V64H300M170 164H300" stroke="currentColor" strokeWidth="2" />
      {[[20, 100], [90, 100], [170, 36], [170, 100], [170, 164], [300, 16], [300, 64], [300, 164]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill="currentColor" />
      ))}
    </svg>
  );
}
