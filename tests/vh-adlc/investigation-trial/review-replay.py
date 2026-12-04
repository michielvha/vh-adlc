#!/usr/bin/env python3
"""Replay a fixed offline trial at a reviewer's request across the macOS sandbox boundary."""

import argparse
import json
from pathlib import Path
import re
import secrets
import subprocess
import sys
import time

from trial_environment import local_environment, save_receipt


SUITE = Path('tests/vh-adlc/investigation-trial')
REQUEST = 'investigation-request.json'
RESULT = 'investigation-result.json'
READY = 'investigation-replay.json'


def wait_for(path, timeout):
    deadline = time.monotonic() + timeout
    while not path.is_file():
        if time.monotonic() >= deadline:
            raise RuntimeError(f'timed out waiting for {path.name}')
        time.sleep(0.25)
    return json.loads(path.read_bytes())


def run(log, cwd, *argv):
    with log.open('wb') as output:
        subprocess.run(argv, cwd=cwd, env=local_environment(), stdout=output, stderr=subprocess.STDOUT,
                       check=True, timeout=90)


def serve(args):
    source, root = args.repo.resolve(), args.root.resolve()
    if not all(re.fullmatch(r'[0-9a-f]{40}', ref) for ref in (args.prior, args.target)):
        raise RuntimeError('use full Git commit IDs for the prior package and target')
    root.mkdir(mode=0o700)
    save_receipt(root / READY, {'target': args.target, 'repetitions': args.repetitions})
    print(root, flush=True)
    request = wait_for(root / REQUEST, 900)
    challenge = request.get('challenge', '')
    if request.get('target') != args.target or not re.fullmatch(r'[0-9a-f]{32}', challenge):
        raise RuntimeError('the request must name the exact target and a 32-digit hexadecimal challenge')

    evidence = root / 'evidence'
    evidence.mkdir()
    result = {'target': args.target, 'challenge': challenge, 'evidence': str(evidence), 'status': 'started'}
    save_receipt(root / 'investigation-started.json', result)
    checkout = root / 'checkout'
    try:
        run(evidence / 'clone.log', root, 'git', 'clone', '-q', '--no-hardlinks', '--no-checkout', str(source), str(checkout))
        run(evidence / 'checkout.log', checkout, 'git', 'checkout', '-q', '--detach', args.target)
        installed = evidence / 'installed'
        run(evidence / 'install.log', checkout, sys.executable, '-B', str(SUITE / 'verify-native-upgrade.py'),
            str(checkout), args.prior, args.target, str(installed))
        for client, model in (('codex', 'gpt-6.2-sol'), ('claude', 'sonnet')):
            for repetition in range(1, args.repetitions + 1):
                name = f'{client}-{repetition}'
                run(evidence / f'{name}.log', checkout, sys.executable, '-B', str(SUITE / 'run-investigation-trial.py'),
                    client, 'candidate', 'foreign-registry', model, str(installed / client / 'home'),
                    str(installed / 'receipt.json'), str(evidence / name), '--dispatch', '--repetition', str(repetition))
    except (OSError, RuntimeError, subprocess.SubprocessError) as error:
        result.update(status='failed', reason=str(error))
        raise
    else:
        result.update(status='passed', repetitions=args.repetitions)
    finally:
        save_receipt(root / RESULT, result)


def request(args):
    root = args.root.resolve()
    ready = wait_for(root / READY, 5)
    if ready['target'] != args.target or (root / REQUEST).exists():
        raise RuntimeError('the replay is reserved for a different target or has already started')
    challenge = secrets.token_hex(16)
    save_receipt(root / REQUEST, {'target': args.target, 'challenge': challenge})
    result = wait_for(root / RESULT, 180)
    if result['target'] != args.target or result['challenge'] != challenge or result['status'] != 'passed':
        raise RuntimeError(f'the requested replay did not pass: {result}')
    print(json.dumps(result))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='operation', required=True)
    host = commands.add_parser('serve', help='Wait for one request and run the fixed proof in a new directory.')
    host.add_argument('repo', type=Path)
    host.add_argument('prior')
    host.add_argument('target')
    host.add_argument('root', type=Path)
    host.add_argument('--repetitions', type=int, choices=range(1, 11), default=10)
    observer = commands.add_parser('request', help='Start and observe an exact replay from the reviewer sandbox.')
    observer.add_argument('root', type=Path)
    observer.add_argument('target')
    args = parser.parse_args()
    (serve if args.operation == 'serve' else request)(args)


if __name__ == '__main__':
    main()
