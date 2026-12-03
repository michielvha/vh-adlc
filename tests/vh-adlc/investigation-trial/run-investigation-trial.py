#!/usr/bin/env python3
"""Capture one native model turn in a separately prepared disposable profile."""

import argparse
import json
import os
from pathlib import Path
import platform
import pwd
import runpy
import shutil
import signal
import subprocess
import sys

from trial_environment import local_environment


helpers = runpy.run_path(str(Path(__file__).with_name('verify-native-upgrade.py')))
prepare = runpy.run_path(str(Path(__file__).with_name('prepare-investigation-fixture.py')))
PLUGIN, SKILL = helpers['PLUGIN'], helpers['SKILL']
run, read_at, fingerprint = helpers['run'], helpers['read_at'], helpers['fingerprint']


def observe_skill(client, repo, env, launcher=(), settings=()):
    if client == 'codex':
        installed = json.loads(run([*launcher, client, 'plugin', 'list', '--marketplace', 'vhco-tools', '--json'], repo, env))
        package = next(p for p in installed['installed'] if p['pluginId'] == PLUGIN and p['enabled'])
        skills = helpers['codex_inventory'](repo, env, launcher)
        skill = next(s for s in skills if s['name'] == 'vh-adlc:vh-adlc-investigate' and s['enabled'])
        return package['version'], Path(skill['path']).resolve()

    installed = json.loads(run([*launcher, client, 'plugin', 'list', '--json'], repo, env))
    package = next(p for p in installed if p['id'] == PLUGIN and p['enabled'])
    commands = helpers['claude_inventory'](repo, env, launcher, settings)
    if not any(item['name'] == 'vh-adlc:vh-adlc-investigate' for item in commands):
        raise RuntimeError('Claude did not discover vh-adlc-investigate')
    return package['version'], (Path(package['installPath']) / SKILL).resolve()


def authenticated(client, repo, env):
    command = ['codex', 'login', 'status'] if client == 'codex' else ['claude', 'auth', 'status', '--json']
    result = subprocess.run(command, cwd=repo, env=env, capture_output=True, timeout=30, check=False)
    return result.returncode == 0 and (client == 'codex' or json.loads(result.stdout)['loggedIn'] is True)


def stage_cache(profile, package, cache):
    lock = json.loads((package / 'vh-adlc.lock.json').read_text())
    asset = 'darwin_' + {'arm64': 'arm64', 'x86_64': 'amd64'}[platform.machine()]
    relative = Path('bin') / lock['version'] / asset / 'vh-adlc'
    source = cache / relative
    expected = lock['assets'][asset]['binary_sha256']
    if fingerprint(source.read_bytes()) != expected:
        raise RuntimeError('cached binary does not match the candidate package lock')
    destination = profile / 'Library/Caches/vh-adlc'
    binary = destination / relative
    binary.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, binary)
    docs = Path('docs') / prepare['PIN']
    shutil.copytree(cache / docs, destination / docs, dirs_exist_ok=True)
    return binary


def seatbelt(profile, output, repo, package):
    host_home = Path(pwd.getpwuid(os.getuid()).pw_dir).resolve()
    if platform.system() != 'Darwin' or any(path.is_relative_to(host_home) for path in (profile, output)):
        raise RuntimeError('the trial needs macOS Seatbelt and a disposable profile and output outside the host home')
    quote = lambda path: json.dumps(str(path))
    rules = [
        '(version 1)',
        '(allow default)',
        f'(deny file-read* (subpath {quote(host_home)}))',
        '(deny file-write*)',
        f'(allow file-write* (subpath {quote(profile)}) (subpath {quote(output)}) (literal "/dev/null"))',
        f'(deny file-write* (subpath {quote(repo)}) (subpath {quote(package)}))',
        f'(allow file-write* (subpath {quote(repo / ".git")}))',
    ]
    return ['/usr/bin/sandbox-exec', '-p', '\n'.join(rules)]


def claude_settings(package, binary):
    installer = package / 'scripts/ensure-vh-adlc.sh'
    commands = [f'bash {installer}', f'bash {installer} --offline']
    commands.extend(f'{binary} {operation} *' for operation in ('knowledge', 'find'))
    commands.append(f'bun {package / "scripts/loop/cli.ts"} context *')
    allowed = ['Skill', 'Read', 'Glob', 'Grep', *(f'Bash({command})' for command in commands)]
    return ['--permission-mode', 'dontAsk', '--tools', 'Bash,Read,Glob,Grep,Skill',
            '--allowedTools=' + ','.join(allowed), '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
            '--no-chrome']


def capture_turn(client, model, repo, env, prompt, output, launcher, settings):
    if client == 'codex':
        # The verified outer Seatbelt policy also covers Codex's subprocesses. macOS cannot nest Seatbelt profiles.
        command = ['codex', '-a', 'never', 'exec', '--sandbox', 'danger-full-access', '--ephemeral',
                   '--json', '--model', model, '-']
    else:
        command = ['claude', '--print', '--verbose', '--output-format', 'stream-json', '--no-session-persistence',
                   *settings, '--model', model]
    with subprocess.Popen([*launcher, *command], cwd=repo, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          stderr=subprocess.PIPE, start_new_session=True) as child:
        try:
            stdout, stderr = child.communicate(prompt, timeout=300)
            exit_code = child.returncode
        except subprocess.TimeoutExpired:
            os.killpg(child.pid, signal.SIGKILL)
            stdout, stderr = child.communicate()
            exit_code = 124
    (output / 'transcript.jsonl').write_bytes(stdout)
    (output / 'stderr.log').write_bytes(stderr)
    return exit_code


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('client', choices=('codex', 'claude'))
    parser.add_argument('stage', choices=('prior', 'candidate'))
    parser.add_argument('case', choices=prepare['CASES'])
    parser.add_argument('model', help='Use the same explicit model for both stages of this client.')
    parser.add_argument('profile', type=Path, help='Home in an isolated trial environment, alongside market.git.')
    parser.add_argument('receipt', type=Path, help='Native install receipt from verify-native-upgrade.py.')
    parser.add_argument('output', type=Path, help='New directory for the fixture and transcript.')
    parser.add_argument('--cache', type=Path, default=Path.home() / 'Library/Caches/vh-adlc',
                        help='Local verified vh-adlc binary and pinned knowledge cache.')
    parser.add_argument('--prior-trial', type=Path, help='Completed baseline trial.json for the same case and repetition.')
    parser.add_argument('--repetition', type=int, choices=range(1, 4), default=1)
    parser.add_argument('--preflight', action='store_true', help='Verify the behavior boundary without a model turn.')
    args = parser.parse_args()

    profile, output = args.profile.resolve(), args.output.resolve()
    mirror = profile.parent / 'market.git'
    if not mirror.is_dir() or not (profile / args.client).is_dir():
        parser.error('expected an existing disposable trial home alongside its Git marketplace mirror')
    receipt = args.receipt.read_bytes()
    host = next(item for item in json.loads(receipt)['hosts'] if item['client'] == args.client)
    expected = host[args.stage]
    subprocess.run(
        [sys.executable, '-B', str(Path(__file__).with_name('prepare-investigation-fixture.py')), args.case, str(output)],
        stdout=subprocess.DEVNULL,
        env=local_environment(),
        check=True,
    )
    repo = output / 'repo'
    env = {
        **local_environment(), 'HOME': str(profile), 'CODEX_HOME': str(profile / 'codex'),
        'CLAUDE_CONFIG_DIR': str(profile / 'claude'), 'XDG_CACHE_HOME': str(profile / 'cache'),
        'TMPDIR': str(profile), 'GIT_CONFIG_GLOBAL': '/dev/null', 'GIT_CONFIG_NOSYSTEM': '1',
        'GIT_CONFIG_COUNT': '1', 'GIT_CONFIG_KEY_0': f'url.{mirror.as_uri()}.insteadOf',
        'GIT_CONFIG_VALUE_0': host['registration'], 'GIT_TERMINAL_PROMPT': '0',
        'DISABLE_AUTOUPDATER': '1', 'DISABLE_TELEMETRY': '1',
    }

    if helpers['git'](mirror, 'rev-parse', 'refs/heads/main') != expected['commit']:
        parser.error('the trial mirror must be pinned to the selected package commit')
    source = read_at(mirror, expected['commit'], SKILL.as_posix())
    if fingerprint(source) != expected['skill_sha256']:
        parser.error('Git skill digest does not match the install receipt')
    client_version = run([args.client, '--version'], repo, env)
    if client_version != host['client_version']:
        parser.error('client version does not match the install receipt')
    version, path = expected['version'], Path(expected['skill_path']).resolve()
    if not path.is_relative_to(profile) or path.read_bytes() != source:
        parser.error('the install receipt does not identify the expected skill in this profile')
    package = path.parents[2]
    binary = stage_cache(profile, package, args.cache)
    launcher = seatbelt(profile, output, repo, package)
    settings = claude_settings(package, binary) if args.client == 'claude' else []
    if observe_skill(args.client, repo, env, launcher, settings) != (version, path):
        parser.error('the native behavior-session settings did not expose the expected installed skill')
    installer = package / 'scripts/ensure-vh-adlc.sh'
    if Path(run([*launcher, 'bash', str(installer), '--offline'], repo, env)) != binary:
        parser.error('the behavior boundary did not resolve the verified binary')
    context = json.loads(run([*launcher, 'bun', str(package / 'scripts/loop/cli.ts'), 'context',
                              '--repo', str(repo), '--default-branch', 'main'], repo, env))
    if not context['freshness']['tip'] or context['plugin']['stale']:
        parser.error('the behavior boundary did not resolve the local fixture context')
    knowledge = json.loads(run([*launcher, str(binary), 'knowledge', '--repo', str(repo),
                                '--plugin-pin', prepare['PIN'], '--page', 'conventions/documentation.md',
                                '--page', 'guides/humanize-prose.md'], repo, env))
    if knowledge['result'] != 'answered':
        parser.error('the behavior boundary could not read the pinned knowledge')
    discovery = json.loads(run([*launcher, str(binary), 'find', '--repo', str(repo),
                                '--plugin-pin', prepare['PIN'], '--slug', 'investigation-fixture'], repo, env))
    if discovery['result'] != 'answered':
        parser.error('the behavior boundary could not run the local feature lookup')
    probe = subprocess.run([*launcher, '/usr/bin/touch', str(repo / 'write-probe')], cwd=repo, env=env,
                           capture_output=True, timeout=15, check=False)
    if not probe.returncode or (repo / 'write-probe').exists():
        parser.error('the behavior boundary allowed a fixture worktree write')

    prompt = (output / 'prompt.txt').read_bytes()
    normalized_settings = [argument.replace(str(package), '<package>').replace(str(profile), '<profile>')
                           for argument in settings]
    metadata = {
        'case': args.case, 'client': args.client, 'stage': args.stage, 'model': args.model, 'repetition': args.repetition,
        'client_version': client_version, 'source_commit': expected['commit'], 'behavior_discovery': 'verified',
        'fixture_commit': helpers['git'](repo, 'rev-parse', 'HEAD'),
        'fixture_tree': helpers['git'](repo, 'rev-parse', 'HEAD^{tree}'),
        'skill_path': str(path), 'skill_sha256': fingerprint(source), 'install_receipt_sha256': fingerprint(receipt),
        'prompt_sha256': fingerprint(prompt), 'model_settings': normalized_settings,
    }
    (output / 'install-receipt.json').write_bytes(receipt)
    if args.preflight:
        metadata['status'] = 'preflight'
    elif authenticated(args.client, repo, env):
        if args.stage == 'candidate':
            if not args.prior_trial:
                parser.error('a candidate model turn needs the completed baseline receipt for this case')
            prior = json.loads(args.prior_trial.read_bytes())
            keys = ('case', 'client', 'client_version', 'fixture_tree', 'prompt_sha256', 'model', 'model_settings', 'repetition')
            if prior['stage'] != 'prior' or prior['status'] != 'captured' or any(prior[key] != metadata[key] for key in keys):
                parser.error('candidate fixture, prompt or model settings differ from the completed baseline')
            metadata['prior_trial_sha256'] = fingerprint(args.prior_trial.read_bytes())
        metadata['model_exit_code'] = capture_turn(args.client, args.model, repo, env, prompt, output, launcher, settings)
        metadata['transcript_sha256'] = fingerprint((output / 'transcript.jsonl').read_bytes())
        metadata['skill_unchanged'] = path.read_bytes() == source
        metadata['status'] = 'captured' if metadata['model_exit_code'] == 0 and metadata['skill_unchanged'] else 'failed'
    else:
        metadata['status'] = 'unauthenticated'
    (output / 'trial.json').write_text(json.dumps(metadata, indent=2) + '\n')
    print(f"{args.client} {args.stage} {args.case}: {metadata['status']}")
    return {'captured': 0, 'preflight': 0, 'unauthenticated': 2, 'failed': 1}[metadata['status']]


if __name__ == '__main__':
    raise SystemExit(main())
