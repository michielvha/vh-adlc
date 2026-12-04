#!/usr/bin/env python3
"""Install and upgrade exact vh-adlc commits via a disposable Git marketplace."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
from queue import Empty, Queue
import shutil
import subprocess
from threading import Thread
from time import monotonic

from trial_environment import local_environment, save_receipt


CATALOG = 'https://github.com/michielvha/vh-adlc.git'
PLUGIN = 'vh-adlc@vhco-tools'
SKILL = Path('skills/vh-adlc-investigate/SKILL.md')


def run(args, cwd, env=None):
    result = subprocess.run(args, cwd=cwd, env=env, text=True, capture_output=True, timeout=60)
    if result.returncode:
        raise RuntimeError(f'{args[0]} {args[1:4]} failed: {result.stderr.strip()}')
    return result.stdout.strip()


def git(repo, *args):
    return run(['git', *args], repo, local_environment())


def read_at(repo, revision, path):
    return subprocess.check_output(['git', 'show', f'{revision}:plugins/vh-adlc/{path}'],
                                   cwd=repo, env=local_environment())


def fingerprint(data):
    return hashlib.sha256(data).hexdigest()


def codex_inventory(cwd, env):
    events = [
        {'id': 1, 'method': 'initialize', 'params': {'clientInfo': {'name': 'vh-adlc-local-upgrade-trial', 'version': '1'}}},
        {'method': 'initialized', 'params': {}},
        {'id': 2, 'method': 'thread/start', 'params': {'cwd': str(cwd), 'ephemeral': True}},
        {'id': 3, 'method': 'skills/list', 'params': {'cwds': [str(cwd)], 'forceReload': True}},
    ]
    with subprocess.Popen(['codex', 'app-server'], cwd=cwd, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          stderr=subprocess.PIPE, text=True) as child:
        replies = Queue()

        def read_replies():
            try:
                for line in child.stdout:
                    replies.put(line)
            finally:
                replies.put(None)

        Thread(target=read_replies, daemon=True).start()
        deadline = monotonic() + 20
        try:
            for event in events:
                child.stdin.write(json.dumps(event) + '\n')
                child.stdin.flush()
                if 'id' not in event:
                    continue
                while True:
                    remaining = deadline - monotonic()
                    if remaining <= 0:
                        raise RuntimeError('Codex did not return its inventory within 20 seconds')
                    try:
                        line = replies.get(timeout=remaining)
                    except Empty as error:
                        raise RuntimeError('Codex did not return its inventory within 20 seconds') from error
                    if line is None:
                        raise RuntimeError('Codex exited before returning its inventory')
                    reply = json.loads(line)
                    if reply.get('id') == event['id']:
                        if 'error' in reply:
                            raise RuntimeError(reply['error'])
                        break
            return [skill for group in reply['result']['data'] for skill in group.get('skills', [])]
        finally:
            child.terminate()
            try:
                child.wait(timeout=3)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait()


def claude_inventory(cwd, env):
    # Initialize a native session without sending a model turn or passing real credentials.
    request = {'type': 'control_request', 'request_id': 'sre-init', 'request': {'subtype': 'initialize'}}
    argv = ['claude', '--print', '--verbose', '--input-format', 'stream-json',
            '--output-format', 'stream-json', '--no-session-persistence']
    result = subprocess.run(argv, cwd=cwd, env=env, input=json.dumps(request) + '\n', text=True,
                            capture_output=True, timeout=20, check=True)
    for line in result.stdout.splitlines():
        value = json.loads(line)
        if value.get('type') == 'control_response' and value['response']['subtype'] == 'success':
            return value['response']['response']['commands']
    raise RuntimeError('Claude exited before returning its initialized session commands')


def version(repo, revision):
    portable = json.loads(read_at(repo, revision, 'plugin.json'))
    claude = json.loads(read_at(repo, revision, '.claude-plugin/plugin.json'))
    if portable['version'] != claude['version']:
        raise RuntimeError('Plugin manifests disagree')
    return portable['version']


def installer_trial(repo, root, client, base, candidate, checkpoint):
    checkpoint('prepare local mirror and profile')
    profile, mirror, work = (root / client / part for part in ('home', 'market.git', 'work'))
    for folder in (profile, mirror, work):
        folder.mkdir(parents=True)
    for folder in ('codex', 'claude', 'cache'):
        (profile / folder).mkdir()
    git(mirror, 'init', '--bare', '-b', 'main')
    git(mirror, 'fetch', '--no-tags', str(repo), base, candidate)
    git(mirror, 'update-ref', 'refs/heads/main', base)
    env = {
        **local_environment(), 'HOME': str(profile), 'CODEX_HOME': str(profile / 'codex'),
        'CLAUDE_CONFIG_DIR': str(profile / 'claude'), 'XDG_CACHE_HOME': str(profile / 'cache'),
        'TMPDIR': str(profile), 'GIT_CONFIG_NOSYSTEM': '1', 'GIT_CONFIG_GLOBAL': '/dev/null',
        'GIT_CONFIG_COUNT': '1', 'GIT_CONFIG_KEY_0': f'url.{mirror.as_uri()}.insteadOf',
        'GIT_CONFIG_VALUE_0': CATALOG, 'GIT_TERMINAL_PROMPT': '0',
        'DISABLE_TELEMETRY': '1', 'DISABLE_AUTOUPDATER': '1',
        'ANTHROPIC_API_KEY': 'fixture', 'ANTHROPIC_BASE_URL': 'http://127.0.0.1:1',
    }

    def native(*args):
        return run([client, *args], work, env)

    def observe(revision):
        expected = version(repo, revision)
        content = read_at(repo, revision, SKILL.as_posix())
        if client == 'codex':
            listed = json.loads(native('plugin', 'list', '--marketplace', 'vhco-tools', '--json'))
            installations = listed['installed']
            enabled = next(item for item in installations if item['pluginId'] == PLUGIN and item['enabled'])
            registry = codex_inventory(work, env)
            offered = next(item for item in registry if item['name'] == 'vh-adlc:vh-adlc-investigate' and item['enabled'])
            skill_path = Path(offered['path'])
            method = 'initialized ephemeral Codex thread and fresh app-server skills/list'
        else:
            installations = json.loads(native('plugin', 'list', '--json'))
            enabled = next(item for item in installations if item['id'] == PLUGIN and item['enabled'])
            if not any(item['name'] == 'vh-adlc:vh-adlc-investigate' for item in claude_inventory(work, env)):
                raise RuntimeError('Claude did not discover vh-adlc-investigate')
            skill_path = Path(enabled['installPath']) / SKILL
            method = 'fresh Claude control initialize with installed registry path'
        expected_path = profile / client / 'plugins/cache/vhco-tools/vh-adlc' / expected / SKILL
        if enabled['version'] != expected or skill_path.resolve() != expected_path or skill_path.read_bytes() != content:
            raise RuntimeError(f'{client} did not resolve the exact skill for {revision}')
        return {'commit': revision, 'version': expected, 'skill_path': str(skill_path),
                'skill_sha256': fingerprint(content), 'discovery_method': method}

    checkpoint('register local marketplace')
    client_version = native('--version')
    native('plugin', 'marketplace', 'add', CATALOG, '--json')
    if client == 'codex':
        settings = (profile / 'codex/config.toml').read_text()
        if 'source_type = "git"' not in settings or CATALOG not in settings:
            raise RuntimeError('Codex did not register the Git marketplace')
    else:
        registration = json.loads((profile / 'claude/plugins/known_marketplaces.json').read_text())['vhco-tools']['source']
        if registration != {'source': 'git', 'url': CATALOG}:
            raise RuntimeError('Claude did not register the Git marketplace')
    checkpoint('install and observe previous package')
    native('plugin', 'add' if client == 'codex' else 'install', PLUGIN, '--json')
    before = observe(base)
    receipt = {'client': client, 'client_version': client_version, 'catalog': 'disposable local Git mirror',
               'registration': CATALOG, 'mirror': [base], 'prior': before}
    checkpoint('upgrade and observe candidate package')
    git(mirror, 'update-ref', 'refs/heads/main', candidate, base)
    native('plugin', 'marketplace', 'upgrade' if client == 'codex' else 'update', 'vhco-tools', '--json')
    native('plugin', 'add' if client == 'codex' else 'update', PLUGIN, '--json')
    receipt['candidate'] = observe(candidate)
    receipt['mirror'].append(candidate)
    return receipt


def main():
    arguments = argparse.ArgumentParser(description=__doc__)
    for argument in ('repo', 'base', 'candidate', 'output'):
        arguments.add_argument(argument)
    arguments.add_argument('--versions', nargs=2, metavar=('PREVIOUS', 'CANDIDATE'), required=True)
    args = arguments.parse_args()
    repo, output = Path(args.repo).resolve(), Path(args.output).resolve()
    for executable in ('git', 'codex', 'claude'):
        if not shutil.which(executable):
            arguments.error(f'missing executable: {executable}')
    base = git(repo, 'rev-parse', '--verify', f'{args.base}^{{commit}}')
    candidate = git(repo, 'rev-parse', '--verify', f'{args.candidate}^{{commit}}')
    if [version(repo, base), version(repo, candidate)] != args.versions:
        arguments.error('the package manifests do not match the requested version pair')
    major, minor, patch = (int(part) for part in args.versions[0].split('.'))
    if args.versions[1] != f'{major}.{minor}.{patch + 1}':
        arguments.error('the candidate must be the next patch after the previous package')
    output.mkdir(mode=0o700)
    receipts = []
    for client in ('codex', 'claude'):
        attempt_path = output / f'{client}-attempt.json'
        attempt = {'client': client, 'base': base, 'candidate': candidate, 'status': 'started'}

        def checkpoint(stage):
            attempt['checkpoint'] = stage
            save_receipt(attempt_path, attempt)

        try:
            receipts.append(installer_trial(repo, output, client, base, candidate, checkpoint))
        except (OSError, RuntimeError, subprocess.SubprocessError, KeyError, ValueError, StopIteration) as error:
            attempt.update(status='failed', reason=str(error))
            raise
        else:
            attempt['status'] = 'passed'
        finally:
            save_receipt(attempt_path, attempt)
        save_receipt(output / f'{client}-receipt.json', receipts[-1])
    result = {'platform': platform.platform(), 'hosts': receipts}
    save_receipt(output / 'receipt.json', result)
    print(output / 'receipt.json')


if __name__ == '__main__':
    main()
