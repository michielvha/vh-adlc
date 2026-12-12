// Applies the theme before the first paint. The landing page is always dark;
// the documentation follows the saved choice, then the system preference.
(function () {
  var root = document.documentElement;
  var stored = null;
  try { stored = localStorage.getItem('vh-adlc-theme'); } catch (_) { /* storage denied */ }
  var docs = location.pathname === '/docs' || location.pathname.indexOf('/docs/') === 0;
  var dark = !docs || (stored ? stored === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches);
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
})();
