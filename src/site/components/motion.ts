import { useEffect } from 'react';
import { useLocation } from 'react-router';

/**
 * Elements marked data-reveal animate in as they arrive. Content is visible by
 * default: only elements still below the screen are held back, and nothing is
 * held back for people who prefer reduced motion or without this script.
 */
export function useReveal() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting && entry.boundingClientRect.top > 0) continue;
          (entry.target as HTMLElement).dataset.state = 'in';
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.dataset.state = 'wait';
      observer.observe(el);
    });
    return () => observer.disconnect();
  }, [pathname]);
}
