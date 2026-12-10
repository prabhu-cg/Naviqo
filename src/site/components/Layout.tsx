import { Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Drawer } from '../../ui/Drawer';
import { ThemeToggle } from '../../ui/theme';
import { APP_URL, MAIN_NAV, SITE } from '../content/site';
import { metaFor } from '../meta';
import { useReveal } from './motion';
import { Logo, StartButton } from './ui';

/** Keep the document's metadata and scroll position in step with client-side navigation. */
function useRouteEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const meta = metaFor(pathname);
    document.title = meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description);
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = canonical.href.replace(/^(https?:\/\/[^/]+).*/, `$1${import.meta.env.BASE_URL.replace(/\/$/, '')}${meta.path}`);
  }, [pathname]);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
}

function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <header className="site-header">
      <div className="wrap">
        <Link to="/" aria-label="Naviqo home" className="home-link"><Logo /></Link>
        <nav aria-label="Main" className="main-nav">
          {MAIN_NAV.map((item) => <NavLink key={item.to} to={item.to}>{item.label}</NavLink>)}
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <StartButton />
          <button type="button" className="btn icon menu-button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <Menu size={18} aria-hidden />
          </button>
        </div>
      </div>
      {open && (
        <Drawer title="Menu" onClose={() => setOpen(false)} footer={<StartButton />}>
          <nav aria-label="Mobile" className="drawer-nav">
            {[...MAIN_NAV, { to: '/about/', label: 'About' }, { to: '/contact/', label: 'Contact' }].map((item, i) => (
              <NavLink key={item.to} to={item.to} data-autofocus={i === 0 ? true : undefined} onClick={() => setOpen(false)}>{item.label}</NavLink>
            ))}
          </nav>
        </Drawer>
      )}
    </header>
  );
}

function Footer() {
  const columns = [
    { title: 'Product', links: [{ to: '/features/', label: 'Features' }, { to: '/how-it-works/', label: 'How It Works' }, { to: '/patterns/', label: 'Navigation Patterns' }, { to: '/pricing/', label: 'Pricing' }] },
    { title: 'Company', links: [{ to: '/resources/', label: 'Resources' }, { to: '/about/', label: 'About' }, { to: '/contact/', label: 'Contact' }] },
    { title: 'Legal', links: [{ to: '/privacy/', label: 'Privacy Policy' }, { to: '/terms/', label: 'Terms of Service' }, { to: '/cookies/', label: 'Cookie Policy' }] },
  ];
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-brand">
          <Logo />
          <p className="footer-tag">{SITE.tagline}</p>
          <p>{SITE.summary}</p>
          <a className="more" href={APP_URL}>Open the app</a>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2>{column.title}</h2>
            <ul>{column.links.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}</ul>
          </nav>
        ))}
        {SITE.social.length > 0 && (
          <ul className="social">{SITE.social.map((s) => <li key={s.href}><a href={s.href} rel="noopener noreferrer">{s.label}</a></li>)}</ul>
        )}
        <p className="copyright">© 2026 Naviqo</p>
      </div>
    </footer>
  );
}

export function Layout() {
  useRouteEffects();
  useReveal();
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}><Outlet /></main>
      <Footer />
    </>
  );
}
