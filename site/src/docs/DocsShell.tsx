import { DocsEnvironmentProvider, type DocsLocation } from 'vhcopress/renderer';
import { DocsIndex, DocsViewer, type DocsCollection } from 'vhcopress/viewer';
import { GitHubIcon, MoonIcon, SunIcon } from '../icons';
import { Link } from '../router';
import { applyTheme, useDocsTheme } from '../theme';
import { useMountEffect } from '../useMountEffect';

const docs: DocsCollection = {
  id: 'docs', docsBase: '/docs', indexFile: '/docs-index.json', searchIndexFile: '/docs-search-index.json',
  title: 'vh-adlc documentation',
  description: 'Install the plugin, take a feature from spec to pull request, and look up operations, commands and tested hosts.',
  trustedHtml: true,
};

interface Props {
  location: DocsLocation;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

export function DocsShell({ location, navigate }: Props) {
  const { theme, choose } = useDocsTheme();
  useMountEffect(() => { applyTheme(theme); });
  const next = theme === 'dark' ? 'light' : 'dark';
  const header = (
    <header className="docs-header">
      <Link to="/" className="docs-brand" aria-label="vh-adlc home">
        <img src="/vhco.png" alt="" width={28} height={28} />
        <span>vh-adlc</span>
      </Link>
      <nav aria-label="Site" className="docs-header-nav">
        <Link to="/docs" aria-current={location.pathname === '/docs' ? 'page' : undefined}>Docs</Link>
        <a href="https://github.com/michielvha/vh-adlc" className="icon-button" aria-label="vh-adlc on GitHub"><GitHubIcon /></a>
        <button type="button" className="icon-button" aria-label={`Use ${next} theme`} onClick={() => { choose(next); }}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </nav>
    </header>
  );
  const footer = (
    <footer className="docs-footer">
      <span>vh-adlc is released under the Apache License 2.0 by VH &amp; Co.</span>
      <a href="https://github.com/michielvha/vh-adlc/tree/main/docs">Edit on GitHub</a>
    </footer>
  );
  const home = /^\/docs\/?$/.test(location.pathname);
  return (
    <DocsEnvironmentProvider value={{ location, navigate, Link, theme, header, footer }}>
      {home ? <DocsIndex collection={docs} /> : <DocsViewer collection={docs} />}
    </DocsEnvironmentProvider>
  );
}
