import { createContext, useContext, useEffect, useState } from 'react';
import type { NavigationConfig } from './types';
import { isCurrentPage } from './utils';

export interface NavigationContextValue {
  config: NavigationConfig;
  /** Prefix that keeps element IDs unique when more than one navigation is on a page. */
  uid: string;
  isCurrent(href: string): boolean;
}

export const NavigationContext = createContext<NavigationContextValue | null>(null);

export function useNavigation(): NavigationContextValue {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('Navigation components must be rendered inside <Navigation>.');
  return value;
}

type Place = Pick<Location, 'origin' | 'pathname' | 'search' | 'hash'>;

/** The page being viewed. It is read after the first render so server rendering matches the browser. */
export function useCurrentPlace(currentPath?: string): Place | null {
  const [place, setPlace] = useState<Place | null>(null);
  useEffect(() => {
    const read = () => setPlace({ origin: window.location.origin, pathname: window.location.pathname, search: window.location.search, hash: window.location.hash });
    read();
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    return () => {
      window.removeEventListener('popstate', read);
      window.removeEventListener('hashchange', read);
    };
  }, []);
  if (currentPath !== undefined) {
    const url = new URL(currentPath, 'http://navigation.local');
    return { origin: url.origin, pathname: url.pathname, search: url.search, hash: url.hash };
  }
  return place;
}

export const makeIsCurrent = (place: Place | null) => (href: string) => !!place && isCurrentPage(href, place);
