import { expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const check = resolve(import.meta.dir, '../../scripts/release/has-product-changes.sh');

test('versions shipped Go or plugin changes across the complete unreleased range', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'product-version-'));
  const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const write = (path: string, value: string) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), value);
  };
  const commit = () => {
    git('add', '.');
    git('commit', '-qm', 'fixture change');
  };
  const classify = () => spawnSync('bash', [check, 'HEAD'], { cwd, encoding: 'utf8' });
  const verify = (expected: boolean) => {
    const result = classify();
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(String(expected));
  };

  try {
    git('init', '-qb', 'main');
    git('config', 'user.name', 'Version fixture');
    git('config', 'user.email', 'fixture@example.com');
    write('plugins/vh-adlc/plugin.json', '{"version":"1.0.0","description":"initial"}');
    write('internal/feature/main.go', 'initial');
    commit();
    expect(classify().status).not.toBe(0);
    git('tag', 'v1.0.0');
    verify(false);

    write('site/index.html', 'site');
    write('docs/get-started/page.md', 'docs');
    write('.github/workflows/ci.yml', 'workflow');
    write('internal/feature/main_test.go', 'test');
    write('plugins/vh-adlc/vh-adlc.lock.json', '{"version":"1.0.0"}');
    write('plugins/vh-adlc/plugin.json', '{"version":"1.0.1","description":"initial"}');
    commit();
    git('tag', 'v1.0.1-preview.1');
    verify(false);

    write('plugins/vh-adlc/plugin.json', '{"version":"1.0.1","description":"updated"}');
    commit();
    verify(true);
    git('tag', 'v1.0.1');
    verify(false);

    write('plugins/vh-adlc/skills/fixture/SKILL.md', '# Skill change');
    commit();
    verify(true);
    git('tag', 'v1.0.2');
    verify(false);

    // A lock commit changes the version in all three manifests and the lock file, which needs no release of its own.
    const manifests = ['plugin.json', '.claude-plugin/plugin.json', '.antigravity-plugin/plugin.json'].map((path) => `plugins/vh-adlc/${path}`);
    for (const path of manifests) write(path, '{"version":"1.0.1","description":"updated"}');
    commit();
    git('tag', 'v1.0.3');
    for (const path of manifests) write(path, '{"version":"1.0.2","description":"updated"}');
    write('plugins/vh-adlc/vh-adlc.lock.json', '{"version":"1.0.3"}');
    commit();
    verify(false);
    for (const path of manifests) {
      write(path, '{"version":"1.0.2","description":"changed"}');
      commit();
      verify(true);
      write(path, '{"version":"1.0.2","description":"updated"}');
      commit();
      verify(false);
    }

    git('mv', 'internal/feature/main.go', 'docs/get-started/former-source.txt');
    commit();
    write('site/index.html', 'new site');
    commit();
    verify(true);
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});
