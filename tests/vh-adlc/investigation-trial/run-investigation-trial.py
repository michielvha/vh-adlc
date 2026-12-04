#!/usr/bin/env python3
"""Check a disposable native profile without starting an authenticated trial."""

import argparse
import json
import os
from pathlib import Path
import platform
import pwd
import runpy
import shlex
import shutil
import subprocess
import sys

from trial_environment import local_environment, save_receipt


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
        '(deny network-outbound)',
        f'(allow file-write* (subpath {quote(profile)}) (subpath {quote(output)}) (literal "/dev/null"))',
        f'(deny file-write* (subpath {quote(repo)}) (subpath {quote(package)}))',
        f'(allow file-write* (subpath {quote(repo / ".git")}))',
    ]
    return ['/usr/bin/sandbox-exec', '-p', '\n'.join(rules)]


def claude_settings(package, binary):
    installer = shlex.quote(str(package / 'scripts/ensure-vh-adlc.sh'))
    commands = [f'bash {installer}', f'bash {installer} --offline']
    commands.extend(f'{shlex.quote(str(binary))} {operation} *' for operation in ('knowledge', 'find'))
    commands.append(f'bun {shlex.quote(str(package / "scripts/loop/cli.ts"))} context *')
    allowed = ['Skill', 'Read', 'Glob', 'Grep', *(f'Bash({command})' for command in commands)]
    return ['--permission-mode', 'dontAsk', '--tools', 'Bash,Read,Glob,Grep,Skill',
            '--allowedTools=' + ','.join(allowed), '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
            '--no-chrome']


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('client', choices=('codex', 'claude'))
    parser.add_argument('stage', choices=('prior', 'candidate'))
    parser.add_argument('case', choices=prepare['CASES'])
    parser.add_argument('model', help='Use the same explicit model for both stages of this client.')
    parser.add_argument('profile', type=Path, help='Home in an isolated trial environment, alongside market.git.')
    parser.add_argument('receipt', type=Path, help='Native install receipt from verify-native-upgrade.py.')
    parser.add_argument('output', type=Path, help='New directory for the fixture and preflight receipt.')
    parser.add_argument('--cache', type=Path, default=Path.home() / 'Library/Caches/vh-adlc',
                        help='Local verified vh-adlc binary and pinned knowledge cache.')
    parser.add_argument('--prior-trial', type=Path, help='Baseline preflight trial.json for the same case and repetition.')
    parser.add_argument('--repetition', type=int, choices=range(1, 11), default=1)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--preflight', action='store_true', help='Run the local setup checks.')
    mode.add_argument('--dispatch', action='store_true', help='Exercise native tools with a local synthetic provider.')
    args = parser.parse_args()

    output = args.output.resolve()
    output.mkdir(mode=0o700)
    receipt = output / 'attempt.json'
    attempt = {'client': args.client, 'stage': args.stage, 'case': args.case, 'repetition': args.repetition,
               'status': 'started', 'checkpoint': 'inputs'}
    def checkpoint(stage):
        attempt['checkpoint'] = stage
        save_receipt(receipt, attempt)

    checkpoint('inputs')
    try:
        verify_preflight(args, output, checkpoint)
    except (OSError, RuntimeError, subprocess.SubprocessError, KeyError, ValueError, StopIteration) as error:
        attempt.update(status='failed', reason=str(error))
        print(f"{attempt['checkpoint']}: {error}", file=sys.stderr)
        return 2
    else:
        attempt.update(status='passed')
        return 0
    finally:
        save_receipt(receipt, attempt)


def verify_preflight(args, output, checkpoint):
    profile = args.profile.resolve()
    fixture = output / 'fixture'
    mirror = profile.parent / 'market.git'
    if not mirror.is_dir() or not (profile / args.client).is_dir():
        raise RuntimeError('expected an existing disposable trial home alongside its Git marketplace mirror')
    receipt = args.receipt.read_bytes()
    host = next(item for item in json.loads(receipt)['hosts'] if item['client'] == args.client)
    expected = host[args.stage]
    checkpoint('fixture')
    subprocess.run(
        [sys.executable, '-B', str(Path(__file__).with_name('prepare-investigation-fixture.py')), args.case, str(fixture)],
        stdout=subprocess.DEVNULL,
        env=local_environment(),
        check=True,
    )
    repo = fixture / 'repo'
    env = {
        **local_environment(), 'HOME': str(profile), 'CODEX_HOME': str(profile / 'codex'),
        'CLAUDE_CONFIG_DIR': str(profile / 'claude'), 'XDG_CACHE_HOME': str(profile / 'cache'),
        'TMPDIR': str(profile), 'GIT_CONFIG_GLOBAL': '/dev/null', 'GIT_CONFIG_NOSYSTEM': '1',
        'GIT_CONFIG_COUNT': '1', 'GIT_CONFIG_KEY_0': f'url.{mirror.as_uri()}.insteadOf',
        'GIT_CONFIG_VALUE_0': host['registration'], 'GIT_TERMINAL_PROMPT': '0',
        'DISABLE_AUTOUPDATER': '1', 'DISABLE_TELEMETRY': '1',
        'CLAUDE_CODE_TMPDIR': str(profile), 'ENABLE_TOOL_SEARCH': 'false',
        'CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC': '1',
    }

    checkpoint('package')
    if helpers['git'](mirror, 'rev-parse', 'refs/heads/main') != expected['commit']:
        raise RuntimeError('the trial mirror must be pinned to the selected package commit')
    source = read_at(mirror, expected['commit'], SKILL.as_posix())
    if fingerprint(source) != expected['skill_sha256']:
        raise RuntimeError('Git skill digest does not match the install receipt')
    client_version = run([args.client, '--version'], repo, env)
    if client_version != host['client_version']:
        raise RuntimeError('client version does not match the install receipt')
    version, path = expected['version'], Path(expected['skill_path']).resolve()
    if not path.is_relative_to(profile) or path.read_bytes() != source:
        raise RuntimeError('the install receipt does not identify the expected skill in this profile')
    checkpoint('native discovery')
    package = path.parents[2]
    binary = stage_cache(profile, package, args.cache)
    launcher = seatbelt(profile, output, repo, package)
    settings = claude_settings(package, binary) if args.client == 'claude' else []
    if observe_skill(args.client, repo, env, launcher, settings) != (version, path):
        raise RuntimeError('the native behavior-session settings did not expose the expected installed skill')
    checkpoint('boundary preflight')
    installer = package / 'scripts/ensure-vh-adlc.sh'
    if Path(run([*launcher, 'bash', str(installer), '--offline'], repo, env)) != binary:
        raise RuntimeError('the behavior boundary did not resolve the verified binary')
    context = json.loads(run([*launcher, 'bun', str(package / 'scripts/loop/cli.ts'), 'context',
                              '--repo', str(repo), '--default-branch', 'main'], repo, env))
    if not context['freshness']['tip'] or context['plugin']['stale']:
        raise RuntimeError('the behavior boundary did not resolve the local fixture context')
    knowledge = json.loads(run([*launcher, str(binary), 'knowledge', '--repo', str(repo),
                                '--plugin-pin', prepare['PIN'], '--page', 'conventions/documentation.md',
                                '--page', 'guides/humanize-prose.md'], repo, env))
    if knowledge['result'] != 'answered':
        raise RuntimeError('the behavior boundary could not read the pinned knowledge')
    discovery = json.loads(run([*launcher, str(binary), 'find', '--repo', str(repo),
                                '--plugin-pin', prepare['PIN'], '--slug', 'investigation-fixture'], repo, env))
    if discovery['result'] != 'answered' or discovery['data']['documents'] != ['docs/specs/investigation-fixture.md']:
        raise RuntimeError('the behavior boundary could not run the local feature lookup')
    probe = subprocess.run([*launcher, '/usr/bin/touch', str(repo / 'write-probe')], cwd=repo, env=env,
                           capture_output=True, timeout=15, check=False)
    if not probe.returncode or (repo / 'write-probe').exists():
        raise RuntimeError('the behavior boundary allowed a fixture worktree write')

    prompt = (fixture / 'prompt.txt').read_bytes()
    normalized_settings = [argument.replace(str(package), '<package>').replace(str(profile), '<profile>')
                           for argument in settings]
    metadata = {
        'case': args.case, 'client': args.client, 'stage': args.stage, 'model': args.model, 'repetition': args.repetition,
        'client_version': client_version, 'source_commit': expected['commit'], 'behavior_discovery': 'verified',
        'fixture_commit': helpers['git'](repo, 'rev-parse', 'HEAD'),
        'fixture_tree': helpers['git'](repo, 'rev-parse', 'HEAD^{tree}'),
        'skill_path': str(path), 'skill_sha256': fingerprint(source), 'install_receipt_sha256': fingerprint(receipt),
        'prompt_sha256': fingerprint(prompt), 'model_settings': normalized_settings,
        'binary_sha256': fingerprint(binary.read_bytes()),
    }
    (output / 'install-receipt.json').write_bytes(receipt)
    checkpoint('receipt pairing')
    if args.prior_trial:
        if args.stage != 'candidate':
            raise RuntimeError('only a candidate preflight takes a baseline receipt')
        prior_bytes = args.prior_trial.read_bytes()
        prior = json.loads(prior_bytes)
        keys = ('case', 'client', 'client_version', 'fixture_tree', 'prompt_sha256', 'model', 'model_settings', 'repetition')
        if prior['stage'] != 'prior' or prior['status'] != 'preflight' or any(prior[key] != metadata[key] for key in keys):
            raise RuntimeError('candidate fixture, prompt or model settings differ from the baseline')
        expected_prior = host['prior']
        if prior['source_commit'] != expected_prior['commit'] or prior['skill_sha256'] != expected_prior['skill_sha256']:
            raise RuntimeError('baseline receipt does not identify the prior package from the candidate upgrade')
        metadata['prior_trial_sha256'] = fingerprint(prior_bytes)
    if args.dispatch:
        checkpoint('synthetic dispatch')
        config = {
            'client': args.client, 'launcher': launcher, 'settings': settings, 'env': env,
            'repo': str(repo), 'package': str(package), 'skill': str(path), 'binary': str(binary),
            'pin': prepare['PIN'], 'model': args.model, 'fixtureHead': metadata['fixture_commit'], 'output': str(output),
        }
        dispatch = Path(__file__).with_name('dispatch.ts')
        result = subprocess.run(['bun', str(dispatch)], cwd=repo, env=local_environment(),
                                input=json.dumps(config), text=True, capture_output=True, timeout=30, check=False)
        if result.returncode:
            raise RuntimeError(result.stderr.strip())
        metadata['dispatch'] = json.loads(result.stdout)
        metadata['dispatch_sha256'] = fingerprint((output / 'dispatch.jsonl').read_bytes())
    metadata['status'] = 'preflight'
    (output / 'trial.json').write_text(json.dumps(metadata, indent=2) + '\n')
    print(f"{args.client} {args.stage} {args.case}: preflight")


if __name__ == '__main__':
    raise SystemExit(main())
