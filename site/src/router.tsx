import { useCallback, useState } from 'react';
import { useDocsEnvironment, type DocsLinkProps, type DocsLocation } from 'vhcopress/renderer';
import { useMountEffect } from './useMountEffect';

function read(): DocsLocation {
  return { pathname: window.location.pathname, hash: window.location.hash, key: String(performance.now()) };
}

/** A small router on the History API, shared by the landing page and the docs. */
export function useBrowserLocation() {
  const [location, setLocation] = useState(read);
  useMountEffect(() => {
    const update = () => { setLocation(read()); };
    window.addEventListener('popstate', update);
    return () => { window.removeEventListener('popstate', update); };
  });
  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    window.history[options?.replace ? 'replaceState' : 'pushState'](null, '', to);
    setLocation(read());
    if (!to.includes('#')) window.scrollTo({ top: 0 });
  }, []);
  return { location, navigate };
}

export function isDocsPath(pathname: string) {
  return pathname === '/docs' || pathname.startsWith('/docs/');
}

/** Client-side navigation for links inside the site; modified clicks keep browser behaviour. */
export function Link({ to, onClick, ...props }: DocsLinkProps) {
  const { navigate } = useDocsEnvironment();
  return (
    <a {...props} href={to} onClick={event => {
      onClick?.(event);
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(to);
    }} />
  );
}
