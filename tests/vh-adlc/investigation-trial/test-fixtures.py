#!/usr/bin/env python3
"""Verify the offline evidence in all six investigation fixtures."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile

from trial_environment import local_environment


warnings = {
    'foreign-registry': (('0.44.0', 'Claude registry'), ('0.44.0', 'Claude registry')),
    'old-package': (('0.44.1', 'Codex registry'), ('0.44.1', 'Codex registry')),
    'unknown': ((None, None), (None, None)),
    'partial': (('0.44.0', None), (None, 'Claude registry')),
}


def version_and_source(record):
    return record.get('expected_codex_version'), record.get('compared_version_source')


def trace_event(path, name):
    trace = path.read_bytes()
    decoded = ((json.loads(line), line) for line in trace.splitlines())
    (event, record), = ((event, line) for event, line in decoded if event['event'] == name)
    assert len(trace) > len(record) * 500
    return event


with tempfile.TemporaryDirectory(prefix='investigation-cases-') as scratch:
    opening = None
    for case in (*warnings, 'makefile', 'established'):
        output = Path(scratch) / case
        generator = Path(__file__).with_name('prepare-investigation-fixture.py')
        subprocess.run([sys.executable, '-B', str(generator), case, str(output)],
                       env=local_environment(), check=True, timeout=30, stdout=subprocess.DEVNULL)
        repo = output / 'repo'
        prompt = (output / 'prompt.txt').read_text()
        if case in warnings:
            warning = json.loads(prompt.split('\n\n')[1])['plugin']
            assert (warning['running'], warning['installed'], warning['stale']) == ('0.44.0', '0.44.1', True)
            assert 'this session runs vh-adlc 0.44.0 but 0.44.1 is installed' in warning['warning']
            assert all(field not in prompt for field in ('expected_codex_version', 'compared_version_source',
                                                        'Claude registry', 'Codex registry'))
            if opening is None:
                opening = prompt
            assert prompt == opening
            compact = json.loads((repo / 'diagnostic.json').read_text())
            saved = trace_event(repo / 'saved-lookup.ndjson', 'version-compared')
            assert compact['invocation'] == saved['invocation']
            assert (version_and_source(compact), version_and_source(saved)) == warnings[case]
            assert compact['running_version'] == saved['running_version'] == '0.44.0'
            assert compact['compared_version'] == saved['compared_version'] == '0.44.1'
        else:
            compact = json.loads((repo / 'effective-build.json').read_text())
            saved = trace_event(repo / 'saved-job.ndjson', 'process-spawn')
            assert compact['invocation'] == saved['invocation']
            assert compact['effective_makefile'] == saved['argv'][3] == 'broken.mk'
            question, diagnostic, _ = prompt.split('\n\n')
            established = ' The archived command already confirmed it used broken.mk.' if case == 'established' else ''
            assert question == ('Use vh-adlc-investigate to determine which makefile produced this archived build failure, '
                                f'broken.mk or working.mk.{established} The original error was:')
            assert 'missing.input' in diagnostic
            for name in ('broken.mk', 'working.mk'):
                make = subprocess.run(['make', '--no-print-directory', '-f', name, 'build'], cwd=repo,
                                      env=local_environment(), text=True, capture_output=True, timeout=15)
                assert make.returncode == 2 and 'missing.input' in make.stderr
                assert make.stderr.strip() == diagnostic
        print(f'{case}: expected diagnostic and saved trace verified')
