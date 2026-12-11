import { useState } from 'react';
import type { DocsTheme } from 'vhcopress/renderer';

const KEY = 'vh-adlc-theme';

function systemTheme(): DocsTheme {
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function storedTheme(): DocsTheme | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function applyTheme(theme: DocsTheme) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#05070d' : '#f6f8fc');
}

/** The documentation theme: the saved choice, otherwise the system preference. */
export function useDocsTheme() {
  const [theme, setTheme] = useState<DocsTheme>(() => storedTheme() ?? systemTheme());
  const choose = (next: DocsTheme) => {
    setTheme(next);
    applyTheme(next);
    try { localStorage.setItem(KEY, next); } catch { /* storage denied: the choice lasts for this page */ }
  };
  return { theme, choose };
}
