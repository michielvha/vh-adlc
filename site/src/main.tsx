import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './index.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRoot } from 'react-dom/client';
import { DocsEnvironmentProvider } from 'vhcopress/renderer';
import { DocsShell } from './docs/DocsShell';
import { Landing } from './landing/Landing';
import { isDocsPath, Link, useBrowserLocation } from './router';

function App() {
  const { location, navigate } = useBrowserLocation();
  if (isDocsPath(location.pathname)) return <DocsShell location={location} navigate={navigate} />;
  return (
    <DocsEnvironmentProvider value={{ location, navigate, Link, theme: 'dark' }}>
      <Landing />
    </DocsEnvironmentProvider>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<QueryClientProvider client={new QueryClient()}><App /></QueryClientProvider>);
