"""Environment for local fixture commands that must ignore the caller's repository."""

import json
import os


def local_environment():
    return {
        'PATH': os.environ.get('PATH', os.defpath),
        'LC_ALL': 'C',
        'GIT_CONFIG_GLOBAL': os.devnull,
        'GIT_CONFIG_NOSYSTEM': '1',
        'GIT_TERMINAL_PROMPT': '0',
    }


def save_receipt(path, data):
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(data, indent=2) + '\n')
    temporary.replace(path)
