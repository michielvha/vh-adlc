#!/usr/bin/env python3
"""Collects trial runs from run.ts into the committed evidence (docs/specs/spec-review-convergence.md).

Usage: python3 -I collect.py <evidence dir> <run output dir> [<run output dir> ...]

For every trial in each run output directory, copies result.txt and history.txt (author trials) and a
redacted copy of each raw transcript into <evidence dir>/<trial>/, and writes <evidence dir>/manifest.json
merging the run manifests. Redaction replaces the account's claude.ai connector names, which a copied
login adds to every session, the account's address, which Claude Code writes into the session context, the
account and organization UUIDs that it writes into the accountUuid and organizationUuid fields, and the host
home directory; it changes nothing else. When another address or account identifier remains, the script stops
before it writes that trial and names the file and line. The manifest keeps
each raw transcript's sha256 next to the redacted copy's, so a raw file kept outside the repository can
be matched to its committed copy.
"""

import hashlib
import json
import os
import re
import shutil
import sys

HOME = os.path.expanduser("~")
RULES = [
    (re.compile(r"claude\.ai (Gmail|Google Calendar|Google Drive|[A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+)*)(?=\\n|\")"), "claude.ai <connector>"),
    (re.compile(r"mcp__claude_ai_[A-Za-z_]+"), "mcp__claude_ai_<tool>"),
    (re.compile(re.escape(HOME) + r"(?=/|\b)"), "~"),
]

ACCOUNT = re.compile(r"The user's email address is ([^\s@\"\\]+@[^\s@\"\\]+)\.(?=[\s\"\\])")
# The same forms and allowlist as tests/vh-adlc/personal-data.ts.
ADDRESS = re.compile(r"[A-Za-z0-9._%+-]+(?:@|%40|\\+u0040)[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
ALLOWED = re.compile(r"[@.]example\.(?:com|net|org)$|\.(?:invalid|test|example)$|@users\.noreply\.github\.com$|^git@github\.com$")

UUID_FIELD = re.compile(r"(accountUuid|organizationUuid)\\*\"\s*:\s*\\*\"([0-9A-Fa-f]{8}(?:-[0-9A-Fa-f]{4}){3}-[0-9A-Fa-f]{12})\\*\"")
SYNTHETIC = {
    "accountUuid": "00000000-0000-4000-8000-000000000001",
    "organizationUuid": "00000000-0000-4000-8000-000000000002",
}
# The same list and rule as SYNTHETIC_IDS and ACCOUNT_ID in personal-data.ts.
SYNTHETIC_IDS = [*SYNTHETIC.values(), "00000000-0000-4000-8000-000000000003", "user-synthetic"]
ACCOUNT_ID = re.compile(r"(?:account|organi[sz]ation|org|user)_?(?:uu)?id\\*\"\s*:\s*\\*\"([^\"\\]+)", re.I)


def sha(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def read(path):
    with open(path) as f:
        return f.read()


def refuse_private(name, text):
    for number, line in enumerate(text.split("\n"), 1):
        # An escaped line break in JSON would otherwise lend its letter to the address after it.
        for address in ADDRESS.findall(re.sub(r"\\+[nrt]", " ", line)):
            if not ALLOWED.search(re.sub(r"%40|\\+u0040", "@", address).lower()):
                sys.exit(f"{name}:{number}: an address outside the allowlist remains after redaction")
        unescaped = re.sub(r"\\+u([0-9A-Fa-f]{4})", lambda m: chr(int(m[1], 16)), line)
        if any(value not in SYNTHETIC_IDS for value in ACCOUNT_ID.findall(unescaped)):
            sys.exit(f"{name}:{number}: an account or organization identifier remains after redaction")


def redact(name, text, accounts):
    for value, replacement in accounts.items():
        text = text.replace(value, replacement)
    for pattern, replacement in RULES:
        text = pattern.sub(replacement, text)
    refuse_private(name, text)
    return text


def main(evidence, runs):
    os.makedirs(evidence, exist_ok=True)
    merged = None
    for run in runs:
        path = os.path.join(run, "manifest.json")
        m = json.loads(read(path))
        # Everything the merged manifest takes from this run, checked before any of its trials is written.
        refuse_private(path, json.dumps(m, indent=2))
        if merged is None:
            merged = {k: v for k, v in m.items() if k != "trials"} | {"runs": [], "trials": []}
        merged["runs"].append({k: m[k] for k in ("checkout", "plugin_dirty", "reviewer_agent_blob", "spec_skill_blob", "date")})
        for t in m["trials"]:
            src = os.path.join(run, "trials", t["trial"])
            dest = os.path.join(evidence, t["trial"])
            raws = [os.path.join(run, entry["file"]) for entry in t["transcripts"]]
            accounts = {}
            for raw in raws:
                text = read(raw)
                accounts |= {address: "owner@example.invalid" for address in ACCOUNT.findall(text)}
                accounts |= {value: SYNTHETIC[field] for field, value in UUID_FIELD.findall(text)}
            texts = {}
            for name in ("result.txt", "history.txt"):
                path = os.path.join(src, name)
                if os.path.exists(path):
                    texts[os.path.join(dest, name)] = redact(path, read(path), accounts)
            outs = [os.path.join(dest, "transcript", os.path.basename(raw)) for raw in raws]
            for raw, out in zip(raws, outs):
                texts[out] = redact(raw, read(raw), accounts)
            shutil.rmtree(dest, ignore_errors=True)
            os.makedirs(os.path.join(dest, "transcript"))
            for path, text in texts.items():
                with open(path, "w") as f:
                    f.write(text)
            files = []
            for entry, out in zip(t["transcripts"], outs):
                files.append({"file": os.path.relpath(out, evidence), "raw_sha256": entry["sha256"], "sha256": sha(out)})
            merged["trials"].append(t | {"checkout": m["checkout"], "transcripts": files})
    merged.pop("checkout", None)
    merged.pop("date", None)
    with open(os.path.join(evidence, "manifest.json"), "w") as f:
        f.write(json.dumps(merged, indent=2) + "\n")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit("usage: collect.py <evidence dir> <run output dir> [...]")
    main(sys.argv[1], sys.argv[2:])
