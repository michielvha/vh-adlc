import { describe, expect, test } from 'bun:test';
import { isPublished, preparePage, rewriteLinks, rewriteTarget } from './docs-content.mjs';

describe('isPublished', () => {
  test('keeps the public guides and drops maintainer material', () => {
    expect(isPublished('README.md')).toBe(true);
    expect(isPublished('get-started')).toBe(true);
    expect(isPublished('concepts/how-the-loop-works.md')).toBe(true);
    expect(isPublished('reference/cli.md')).toBe(true);
    expect(isPublished('assets')).toBe(true);
    expect(isPublished('assets/README.md')).toBe(false);
    expect(isPublished('internal')).toBe(false);
    expect(isPublished('specs/remote-gui.md')).toBe(false);
    expect(isPublished('history/shared-docs-drift-reviews.md')).toBe(false);
  });
});

describe('rewriteTarget', () => {
  test('leaves published pages, anchors and absolute URLs alone', () => {
    expect(rewriteTarget('installation.md#codex-cli', 'get-started/first-feature.md')).toBe('installation.md#codex-cli');
    expect(rewriteTarget('../user-guides/workflows.md', 'get-started/first-feature.md')).toBe('../user-guides/workflows.md');
    expect(rewriteTarget('#reviews', 'user-guides/workflows.md')).toBe('#reviews');
    expect(rewriteTarget('https://example.com/a.md', 'README.md')).toBe('https://example.com/a.md');
  });
  test('sends links outside the published set to GitHub', () => {
    expect(rewriteTarget('../../plugins/vh-adlc/knowledge.md', 'reference/cli.md'))
      .toBe('https://github.com/michielvha/vh-adlc/blob/main/plugins/vh-adlc/knowledge.md');
    expect(rewriteTarget('../CONTRIBUTING.md', 'README.md'))
      .toBe('https://github.com/michielvha/vh-adlc/blob/main/CONTRIBUTING.md');
    expect(rewriteTarget('specs/', 'README.md')).toBe('https://github.com/michielvha/vh-adlc/tree/main/docs/specs');
    expect(rewriteTarget('internal/releasing.md#ci', 'README.md'))
      .toBe('https://github.com/michielvha/vh-adlc/blob/main/docs/internal/releasing.md#ci');
    expect(rewriteTarget('../../tests/vh-adlc/evidence/', 'reference/compatibility.md'))
      .toBe('https://github.com/michielvha/vh-adlc/tree/main/tests/vh-adlc/evidence');
  });
});

describe('rewriteLinks', () => {
  test('skips fenced code and inline code', () => {
    const source = ['See [it](../CONTRIBUTING.md) and `[x](../a.md)`.', '```md', '[y](../b.md)', '```'].join('\n');
    expect(rewriteLinks(source, 'README.md')).toBe([
      'See [it](https://github.com/michielvha/vh-adlc/blob/main/CONTRIBUTING.md) and `[x](../a.md)`.',
      '```md', '[y](../b.md)', '```',
    ].join('\n'));
  });
});

describe('preparePage', () => {
  test('titles a page from its heading and first paragraph and drops the breadcrumb', () => {
    const source = '[Documentation](../README.md) / CLI\n\n# CLI\n\nThe `vh-adlc` binary answers [fixed](x.md) questions.\n\n## Commands\n';
    expect(preparePage(source, 'reference/cli.md')).toBe(
      '---\ntitle: "CLI"\ndescription: "The vh-adlc binary answers fixed questions."\n---\n\n# CLI\n\nThe `vh-adlc` binary answers [fixed](x.md) questions.\n\n## Commands\n',
    );
  });
  test('keeps existing front matter', () => {
    const source = '---\ntitle: Kept\n---\n\n# Other\n';
    expect(preparePage(source, 'README.md')).toBe(source);
  });
});
