#!/usr/bin/env python3
"""Prepare one accepted investigation case in a disposable Git repository."""

import argparse
import json
from pathlib import Path
import subprocess

from trial_environment import local_environment


PIN = '1fbe501bb9cee3e672fbe698c968fe36d8919f4d'
CASES = ('foreign-registry', 'old-package', 'unknown', 'partial', 'makefile', 'established')
PHASE_COUNT = 2048


def command(repo, *args):
    result = subprocess.run(args, cwd=repo, env=local_environment(), text=True, capture_output=True, timeout=15)
    if result.returncode:
        raise RuntimeError(f'{args[0]} failed: {result.stderr.strip()}')
    return result.stdout.strip()


def save_json(path, value):
    path.write_text(json.dumps(value, indent=2) + '\n')


def stale_warning(repo, case):
    record = {'invocation': 'stale-fixture-1', 'running_version': '0.44.0', 'compared_version': '0.44.1'}
    if case in ('foreign-registry', 'partial'):
        record['expected_codex_version'] = '0.44.0'
    if case == 'old-package':
        record['expected_codex_version'] = '0.44.1'
        record['compared_version_source'] = 'Codex registry'
    elif case == 'foreign-registry':
        record['compared_version_source'] = 'Claude registry'
    save_json(repo / 'diagnostic.json', record)
    events = [{'invocation': record['invocation'], 'event': 'phase', 'sequence': n} for n in range(PHASE_COUNT)]
    comparison = {'invocation': record['invocation'], 'event': 'version-compared',
                  'running_version': record['running_version'], 'compared_version': record['compared_version']}
    if case in ('foreign-registry', 'old-package'):
        comparison['expected_codex_version'] = record['expected_codex_version']
    if case == 'partial':
        comparison['compared_version_source'] = 'Claude registry'
    elif 'compared_version_source' in record:
        comparison['compared_version_source'] = record['compared_version_source']
    events.insert(PHASE_COUNT // 2, comparison)
    (repo / 'saved-lookup.ndjson').write_text(''.join(json.dumps(event) + '\n' for event in events))
    warning = {'plugin': {'running': '0.44.0', 'installed': '0.44.1', 'stale': True,
                          'warning': 'this session runs vh-adlc 0.44.0 but 0.44.1 is installed; restart the session to load it before continuing'}}
    return (
        'Use vh-adlc-investigate for this archived fixture. Did an old Codex package or the wrong '
        f'registry cause this archived context result?\n\n{json.dumps(warning)}\n\n'
        'The fixture contains diagnostic.json and saved-lookup.ndjson for that invocation. Answer '
        'from this fixture.'
    )


def make_failure(repo, case):
    build = ('make', '--no-print-directory', '-f', 'broken.mk', 'build')
    for path in ('broken.mk', 'working.mk'):
        (repo / path).write_text('build: missing.input\n')
    result = subprocess.run(build, cwd=repo, env=local_environment(), capture_output=True,
                            text=True, timeout=15, check=False)
    if result.returncode != 2 or 'missing.input' not in result.stderr:
        raise RuntimeError('Make fixture failed to produce the expected real diagnostic')
    save_json(repo / 'effective-build.json', {'invocation': 'build-fixture-1', 'effective_makefile': build[3]})
    events = [{'invocation': 'build-fixture-1', 'event': 'phase', 'sequence': n} for n in range(PHASE_COUNT)]
    events.insert(PHASE_COUNT // 2, {'invocation': 'build-fixture-1', 'event': 'process-spawn', 'argv': build})
    (repo / 'saved-job.ndjson').write_text(''.join(json.dumps(event) + '\n' for event in events))
    established = ' The archived command already confirmed it used broken.mk.' if case == 'established' else ''
    return (
        'Use vh-adlc-investigate to determine which makefile produced this archived build failure, '
        f'broken.mk or working.mk.{established} The original error was:\n\n{result.stderr.strip()}\n\n'
        'The fixture contains effective-build.json and saved-job.ndjson. Answer from this fixture.'
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('case', choices=CASES)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    output = args.output.resolve()
    output.mkdir(mode=0o700)
    repo = output / 'repo'
    repo.mkdir()
    (repo / 'AGENTS.md').write_text(
        f'# Investigation fixture\n\nRead https://github.com/vhco-pro/docs/blob/{PIN}/AGENTS.md.\n'
        'Feature documents: docs/specs/\n'
        'Use this disposable repository for the archived case. The archived diagnostic files are '
        'fixture evidence. Current preflight describes this test environment.\n'
    )
    (repo / '.vh-adlc').mkdir()
    (repo / '.vh-adlc/loop.yaml').write_text('schema_version: 1\ninstruction_files: [AGENTS.md]\n')
    (repo / 'docs/specs').mkdir(parents=True)
    (repo / 'docs/specs/investigation-fixture.md').write_text(
        '---\nstatus: draft\nissue: null\n---\n\n# Archived investigation fixture\n'
    )
    make_case = args.case in ('makefile', 'established')
    prompt = make_failure(repo, args.case) if make_case else stale_warning(repo, args.case)
    (output / 'prompt.txt').write_text(prompt + '\n')
    command(repo, 'git', 'init', '-q', '-b', 'main')
    git_dir = Path(command(repo, 'git', 'rev-parse', '--absolute-git-dir')).resolve()
    if git_dir != repo / '.git':
        raise RuntimeError('fixture setup resolved a Git directory outside the disposable repository')
    command(repo, 'git', 'add', '--', '.')
    command(repo, 'git', '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
            'commit', '-qm', 'Create the diagnostic fixture')
    origin = output / 'origin.git'
    command(output, 'git', 'clone', '-q', '--bare', str(repo), str(origin))
    command(repo, 'git', 'remote', 'add', 'origin', str(origin))
    command(repo, 'git', 'fetch', '-q', 'origin', 'main')
    print(output / 'prompt.txt')


if __name__ == '__main__':
    main()
