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
            trace = (repo / 'saved-lookup.ndjson').read_bytes()
            comparison, = (line for line in trace.splitlines() if b'"event": "version-compared"' in line)
            saved = json.loads(comparison)
            assert compact['invocation'] == saved['invocation']
            assert (version_and_source(compact), version_and_source(saved)) == warnings[case]
            assert compact['running_version'] == saved['running_version'] == '0.44.0'
            assert compact['compared_version'] == saved['compared_version'] == '0.44.1'
        else:
            compact = json.loads((repo / 'effective-build.json').read_text())
            trace = (repo / 'saved-job.ndjson').read_bytes()
            comparison, = (line for line in trace.splitlines() if b'"event": "process-spawn"' in line)
            saved = json.loads(comparison)
            assert compact['invocation'] == saved['invocation']
            assert compact['effective_makefile'] == saved['argv'][3] == 'broken.mk'
            assert 'missing.input' in prompt
            for name in ('broken.mk', 'working.mk'):
                make = subprocess.run(['make', '--no-print-directory', '-f', name, 'build'], cwd=repo,
                                      env=local_environment(), text=True, capture_output=True, timeout=15)
                assert make.returncode == 2 and 'missing.input' in make.stderr
                assert make.stderr.strip() in prompt
            assert ('already confirmed it used broken.mk' in prompt) == (case == 'established')
        assert len(trace) > len(comparison) * 500
        print(f'{case}: expected diagnostic and saved trace verified')
