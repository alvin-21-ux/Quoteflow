import { useEffect, useState } from 'react';

export type Route =
  | { name: 'dashboard' }
  | { name: 'new'; from?: string }
  | { name: 'quotes' }
  | { name: 'quote'; id: string }
  | { name: 'edit'; id: string }
  | { name: 'settings' };

/**
 * Tiny hash router (#/quotes/QF-1001). Hash routing means the app works on any
 * static host — including Cloudflare Pages — without redirect rules.
 */
export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(query);

  if (parts.length === 0) return { name: 'dashboard' };
  if (parts[0] === 'new') return { name: 'new', from: params.get('from') ?? undefined };
  if (parts[0] === 'settings') return { name: 'settings' };
  if (parts[0] === 'quotes') {
    if (parts.length === 1) return { name: 'quotes' };
    const id = decodeURIComponent(parts[1]);
    if (parts[2] === 'edit') return { name: 'edit', id };
    return { name: 'quote', id };
  }
  return { name: 'dashboard' };
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function navigate(path: string): void {
  window.location.hash = path;
}

export const paths = {
  dashboard: '/',
  newQuote: '/new',
  duplicate: (id: string) => `/new?from=${encodeURIComponent(id)}`,
  quotes: '/quotes',
  quote: (id: string) => `/quotes/${encodeURIComponent(id)}`,
  edit: (id: string) => `/quotes/${encodeURIComponent(id)}/edit`,
  settings: '/settings',
};

/** Use for <a href>. */
export const href = (path: string): string => `#${path}`;
