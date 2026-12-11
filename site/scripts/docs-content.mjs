// Decides which parts of ../docs the site publishes and points links that leave
// the published set at the repository on GitHub.
import { posix } from 'node:path';

export const repositoryUrl = 'https://github.com/michielvha/vh-adlc';

/** Top-level folders under docs/ that the site publishes. Everything else stays in the repository. */
export const publishedFolders = ['get-started', 'concepts', 'user-guides', 'reference', 'security', 'comparisons', 'assets'];

/** True for docs/README.md and for files and folders under a published folder. */
export function isPublished(path) {
  const clean = path.replace(/^\.\//, '');
  if (clean === 'README.md') return true;
  if (clean === 'assets/README.md') return false;
  const [top] = clean.split('/');
  return publishedFolders.includes(top);
}

/**
 * Rewrites one relative link target found in `fromPath` (relative to docs/).
 * Returns the target unchanged when it stays inside the published Markdown set,
 * and an absolute GitHub URL when it leaves it.
 */
export function rewriteTarget(target, fromPath) {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(target)) return target;
  const suffixAt = target.search(/[?#]/);
  const suffix = suffixAt < 0 ? '' : target.slice(suffixAt);
  const bare = suffixAt < 0 ? target : target.slice(0, suffixAt);
  if (!bare) return target;
  const resolved = posix.normalize(posix.join(posix.dirname(`docs/${fromPath}`), bare));
  const insideDocs = resolved.startsWith('docs/');
  const docsPath = insideDocs ? resolved.slice('docs/'.length) : '';
  const isPage = /\.md$/i.test(bare);
  const isImage = /\.(?:png|jpe?g|gif|svg|webp|avif)$/i.test(bare);
  if (insideDocs && isPublished(docsPath) && (isPage || isImage)) return target;
  const kind = bare.endsWith('/') || !posix.extname(bare) ? 'tree' : 'blob';
  return `${repositoryUrl}/${kind}/main/${resolved.replace(/\/$/, '')}${suffix}`;
}

/**
 * Prepares one page for the site: drops the repository breadcrumb line, gives pages without
 * front matter a title and description from their first heading and paragraph, and rewrites links.
 */
export function preparePage(content, fromPath) {
  let body = content.replace(/^\[[^\]]+\]\([^)]*README\.md\)(?: \/ [^\n]*)?\n+(?=# )/, '');
  if (!body.startsWith('---\n')) {
    const title = body.match(/^# (.+)$/m)?.[1]?.trim();
    const afterTitle = title ? body.slice(body.indexOf(`# ${title}`) + title.length + 2) : body;
    const paragraph = afterTitle.split(/\n\s*\n/).map(part => part.trim())
      .find(part => part && !/^(?:[#>|`*-]|\d+\.|<|!\[)/.test(part));
    const description = paragraph
      ?.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*_]/g, '').replace(/\s+/g, ' ').trim();
    const lines = [];
    if (title) lines.push(`title: ${JSON.stringify(title.replace(/[`*_]/g, ''))}`);
    if (description) lines.push(`description: ${JSON.stringify(description)}`);
    if (lines.length) body = `---\n${lines.join('\n')}\n---\n\n${body}`;
  }
  return rewriteLinks(body, fromPath);
}

/** Rewrites inline Markdown link and image targets outside fenced code blocks. */
export function rewriteLinks(content, fromPath) {
  let fence = null;
  return content.split('\n').map(line => {
    const marker = line.match(/^\s*(`{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1][0];
      else if (marker[1][0] === fence) fence = null;
      return line;
    }
    if (fence) return line;
    return line
      .split(/(`[^`]*`)/)
      .map(part => part.startsWith('`') ? part : part.replace(/(\]\()([^)\s]+)((?:\s+"[^"]*")?\))/g,
        (_, open, target, close) => `${open}${rewriteTarget(target, fromPath)}${close}`))
      .join('');
  }).join('\n');
}
