#!/usr/bin/env python3
"""Verify that fixture setup never stages or commits in an inherited repository."""

import os
from pathlib import Path
import subprocess
import sys
import tempfile

from trial_environment import local_environment


def git(repo, *args):
    return subprocess.check_output(['git', *args], cwd=repo, env=local_environment(), timeout=15)


with tempfile.TemporaryDirectory(prefix='investigation-isolation-') as tmp:
    root = Path(tmp).resolve()
    sentinel = root / 'sentinel'
    sentinel.mkdir()
    (sentinel / 'preserve.txt').write_text('tracked sentinel\n')
    git(sentinel, 'init', '-q', '-b', 'main')
    git(sentinel, 'add', '--', 'preserve.txt')
    git(sentinel, '-c', 'user.name=Sentinel', '-c', 'user.email=sentinel@example.invalid', 'commit', '-qm', 'Sentinel')
    before_head = git(sentinel, 'rev-parse', 'HEAD')
    before_index = (sentinel / '.git/index').read_bytes()

    fixture = root / 'fixture'
    polluted = dict(os.environ, GIT_DIR=str(sentinel / '.git'), GIT_INDEX_FILE=str(sentinel / '.git/index'))
    generator = Path(__file__).with_name('prepare-investigation-fixture.py')
    subprocess.run([sys.executable, '-B', str(generator), 'foreign-registry', str(fixture)],
                   env=polluted, check=True, timeout=30, stdout=subprocess.DEVNULL)

    assert git(sentinel, 'rev-parse', 'HEAD') == before_head
    assert (sentinel / '.git/index').read_bytes() == before_index
    assert git(sentinel, 'status', '--porcelain') == b''
    assert git(fixture / 'repo', 'rev-parse', '--absolute-git-dir').decode().strip() == str(fixture / 'repo/.git')
    assert b'diagnostic.json' in git(fixture / 'repo', 'ls-tree', '--name-only', 'HEAD')
    print('Fixture commit stayed in its own repository. The sentinel HEAD, index and worktree were preserved.')
