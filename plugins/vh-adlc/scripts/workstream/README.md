# Mac Workstreams dashboard

## Private Mac dashboard

The private hub shows the orchestrator's most recently approved report. It lists
the available choices and flags any recorded recommendation. Use **Open chat**
to reach the Claude session you paired with that decision and answer there. The
ordinary workstream ledger still holds coordination and dated owner answers.

Choose **Archived** to see archived sessions. **All** and **Finished** show
sessions that are still in the queue, including finished sessions awaiting
close-out. A report can set `archived: true` on a session. The Markdown adapter
also recognizes archived states recorded in the Mac ledger.

With a repository configured, work-item and commit references link to GitHub.
Status icons show the open, closed, draft or merged state recorded in the
report. A typed report can carry repository-wide reference facts in
`references` and a session's primary work item in `reference`. Unverified
states are labelled as unrecorded.

### Install from a selected marketplace commit

Run the hub, publisher, and browser in your trusted Mac account. Run checkout
processes in a different, non-admin account while the trusted installation,
state, keys, or sockets exist. The launcher checks its input paths and the
owner-only dashboard settings. Make a separate clone of the upstream marketplace
in an owner-only directory outside the checkout used by the orchestrator.
Verify the upstream and the exact commit before installation. Use an absolute,
physical path to your supported Bun executable, such as a selected Homebrew
Cellar binary. An executable symlink is refused.

Set `marketplace` to the protected clone, `revision` to its approved full
40-character commit, and `runtime` to that physical Bun executable. Inspect the
launcher at the selected commit before running it.

```sh
umask 077
git -C "$marketplace" show "$revision:plugins/vh-adlc/scripts/workstream/launch.sh" > "$marketplace/dashboard-launch.sh"
/bin/bash -p "$marketplace/dashboard-launch.sh" install codex "$marketplace" "$revision" "$runtime"
dashboard="$HOME/.vh-adlc-dashboard/launch.sh"
"$dashboard" exec --help
```

Use `claude` to select the Claude marketplace catalog. Installation reads the
catalog and exact Git blobs from the protected clone, verifies the full payload,
and atomically selects one sealed version under
`~/.vh-adlc-dashboard/versions`. Each running hub serves its original assets.
A new owner CLI checks the running hub's API before it writes. Keep old
directories while any process could use them. To revert the selection, run
`"$dashboard" select "$previous_revision"` with a previously installed commit.
A hub refuses an incompatible disk schema before altering the store. Stop the
hub and let any in-flight launch finish before switching versions for rollout or
rollback. Start the selected version with its own store. Keep the existing
version 1 store with its installed revision. For this version, choose a fresh
store name and use a newly prepared report from the ledger to populate it.

If an installer is interrupted, `"$dashboard" exec --help` checks the current
selection. After confirming no installer is running, remove an abandoned
`.update-lock` and its incomplete `.install.*` directory if necessary. A
directory under `versions` without a sealed mode is ineligible for selection.
Check that it is inactive and finish a fresh install from the same verified
revision.

### Configure trusted HTTPS and start the hub

Keep the dedicated issuer key and certificate in the owner-only store
directory as `issuer-key.pem` and `issuer.pem`, both mode `0600`. Use a
dedicated CA with server TLS trust and a DNS constraint for
`.workstream.localhost`. The hub creates a new, short-lived leaf with one
exact hostname per launch. Use the printed hostname with its port.

Choose a fresh name and create its issuer once. Keep the private key in
owner-only storage.

```sh
store_name=mac-dashboard
settings="$HOME/.vh-adlc-dashboard/stores-v2/$store_name"
umask 077
mkdir -p -m 700 "$settings"
issuer_config=$(mktemp "$settings/issuer.XXXXXXXX")
cat > "$issuer_config" <<'CA'
[req]
distinguished_name=subject
x509_extensions=ca
[subject]
[ca]
basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
nameConstraints=critical,permitted;DNS:.workstream.localhost
CA
/usr/bin/openssl req -x509 -nodes -newkey rsa:3072 -days 90 -config "$issuer_config" \
  -subj '/CN=vh-adlc Mac Workstream Dashboard Issuer' \
  -keyout "$settings/issuer-key.pem" -out "$settings/issuer.pem"
rm "$issuer_config"
/usr/bin/openssl x509 -in "$settings/issuer.pem" -noout -fingerprint -sha256
```

Compare that SHA-256 fingerprint with the certificate you select in your
browser's trust settings. On macOS, the trusted owner can import the certificate
in Keychain Access and configure SSL trust. Firefox can use approved macOS
roots or import the same certificate in its own certificate settings. Keep the
key out of the browser and account trust store. When rotating the issuer, verify
the new fingerprint, replace the protected files, remove the old trust entry,
and restart. A hub run needs a restart before its leaf expires.
[Chromium local trust](https://chromium.googlesource.com/chromium/src/+/main/net/data/ssl/chrome_root_store/faq.md)
[Firefox certificate authority setup](https://support.mozilla.org/en-US/kb/setting-certificate-authorities-firefox)

```sh
repository="https://github.com/OWNER/REPOSITORY"
"$dashboard" exec hub serve --workspace local --workstream mac --source 'Mac workstream' --store "$store_name" --repository "$repository"
```

Use the repository from the Mac ledger URL at first launch and on restart.
A store started without a repository needs a new store name for Markdown publication. Open the
printed HTTPS URL and sign in as `owner` with that
run's browser password. Keep the administrator secret for the owner terminal.
It goes into the hidden prompt for each owner command. Stop the hub with
Ctrl-C. The prior report and receipts survive restart. Activate a new grant
with the current CLI and current hub, then publish a report to enable chat
links again. After ordinary Mac sleep, the same running hub restores eligible
links on the next successful refresh. If a report expires before wake, the
dashboard keeps its questions and answer channels visible. Continue the chat
in its native app.

### Prepare and publish a report

Give the orchestrator the path to its owner-managed preparation record.
For a new exchange, use a protected `.yaml` file with one field per line, the
two accounts' actual numeric UIDs and a physical exchange directory. An
existing exchange can keep its explicit protected JSON path.

```yaml
enabled: true
ownerUid: 501
harnessUid: 502
workspaceId: local
workstreamId: mac
source: Mac workstream
exchangeRoot: /absolute/protected/exchange
```

Keep the record mode `0600`, owned by the trusted owner. Give the harness a
named file ACL for `read,readattr,readsecurity` and a named directory ACL for
`search,readattr,readsecurity` where needed. Place it in a separate
owner-controlled directory. The exchange root is mode `0700` and belongs to
the harness. Give the owner a named ACL for
`list,search,readattr,readsecurity`. For example, with the corresponding
short account name in `owner_account`, the harness can use
`chmod +a "user:$owner_account allow list,search,readattr,readsecurity" "$exchange"`.
The two paths need physical, non-replaceable ancestors. Use a protected shared
location or an account tree with the required traversal already in place.
Enable only this workstream's binding. Before using it with live data,
check that a third, unrelated non-admin UID cannot traverse the exchange
or read its bundles.

After its normal status pass, the orchestrator runs `hub prepare --config
FILE --bundle` from its installed plugin with observed report data on stdin.
To carry verified GitHub states with a Markdown ledger, send one JSON object with
`repository`, `markdown` and `references` instead of a typed report. The repository
must match the ledger URL. Each reference has a positive `number`, a `kind`
of `issue` or `pull-request`, and the observed `state`. Use `unknown` when a
known item's check failed and an empty array when no items were checked. The
command uses the supplied observations without contacting GitHub. Start the hub
with `--repository` set to the same canonical repository URL for either Markdown mode.
The publisher refuses a newly prepared Markdown report if that destination differs or is unset.
Earlier reports with no recorded repository can still link full matching GitHub URLs.
If exact choice replies in the ledger name different channels, the dashboard
shows each channel beside its reply. On its own indented line before the
optional reply, put `Authorization: <what this allows>` with the relevant choice.

```markdown
A: Update the guide.
   Authorization: Change README and the workflow guide.
   Reply in "Worker": "update the guide"
```

```sh
bun "$workstream_cli" hub prepare --config "$prepare_record" --bundle \
  --markdown-observations --workspace local --workstream mac --source 'Mac workstream' \
  --ledger-url "$ledger_url" --observed-at "$observed_at" < "$observed_markdown_json"
```

An explicit dashboard request adds `--requested` and returns the completed
path and SHA-256. A routine pass is quiet. Look under the exchange root for
`report-*` directories containing `report.jsonl` and `report.sha256`. The
Mac Markdown adapter also accepts `--markdown --workspace ID --workstream ID
--source LABEL --ledger-url URL --observed-at TIME` with the observed ledger
text on stdin. The adapter does not fetch the ledger.

Use a mode-`0700` input directory in private owner storage. Select one completed
bundle and confirm its path and checksum. Keep that digest in `bundle_sha256`.
Give `--to` a new private file path and pass the retained digest to `--sha256`.
An interruption before the final path appears leaves it available for retry.
If it already exists after an interruption, compare its checksum with the
selected bundle before publishing. The copy command never replaces it.

```sh
"$dashboard" exec hub copy --config "$prepare_record" --bundle "$bundle" --to "$private_report" --sha256 "$bundle_sha256"
"$dashboard" exec hub activate --workspace local --workstream mac
"$dashboard" exec hub publish --workspace local --workstream mac < "$private_report"
```

The default grant accepts observations up to two hours old. Review the
binding and full report in the terminal, then enter `yes` to publish those
bytes. On an uncertain result, look up the IDs from the `attempt` record.

```sh
"$dashboard" exec hub receipt --workspace local --workstream mac \
  --store "$store_id" --grant "$grant_id" --event "$event_id"
```

A `not_found` receipt is an observation at lookup time. A pending attempt
can still commit. Leave completed bundles and staging from other invocations
in the protected exchange.

### Pair a question

Run the current CLI with the current hub to pair or unpair either provider.
The preceding CLI and hub can still work together on their original store.

Copy the Remote Control URL from the intended Claude session's status
panel. Use its clean `https://claude.ai/code/...` address. Review the exact
question, its current publication, and the canonical destination in the
terminal before answering `yes`.

```sh
"$dashboard" exec hub pair --workspace local --workstream mac --question "$question_id" --url "$claude_url"
```

For a Codex desktop chat on this Mac, open the intended chat and use
**Copy chat deep link** (Command-Option-L). Check that the copied link opens
that same chat. Use the resulting `codex://threads/<uuid>` link:

```sh
"$dashboard" exec hub pair --workspace local --workstream mac --question "$question_id" --provider codex --url "$codex_url"
```

The browser may ask you to open the ChatGPT desktop app. The question and
its recorded answer channel remain available if you decline or the app is
unavailable. [Codex desktop commands](https://learn.chatgpt.com/docs/reference/commands)

Use `hub unpair --workspace local --workstream mac --question "$question_id"`
to disable that link or `hub withdraw --workspace local --workstream mac` to
end the grant. After a new publication, confirm each destination again. A
stale question remains readable with the recorded answer channel and its
choices. [Claude Remote Control](https://code.claude.com/docs/en/remote-control)

Transfer and administration records are JSON lines with schema version 1.
`copy` reports `copied` with its SHA-256 or `refused` with `invalid_bundle` and exit 2. The owner commands
report `activated`, `withdrawn`, `paired`, `unpaired` or `current` on success
and `refused` with a reason when the operation is denied.

If an administration command reports `unconfirmed`, run `hub status` with the
same workspace and workstream before confirming another change. Add
`--question "$question_id"` to check the current pairing and destination.

### Verify the installed private dashboard

On the Mac, use disposable home-directory fixtures. Install
`typescript`, `@types/node`, `bun-types`, and `playwright-core@1.65.1` in
a temporary dependency directory. Install the Playwright Chromium and Firefox
builds there. Set the three paths below to those dependencies.

```sh
export WORKSTREAM_VERIFY_TSC="$qa/node_modules/typescript/bin/tsc"
export WORKSTREAM_VERIFY_TYPES="$qa/node_modules/@types"
export WORKSTREAM_VERIFY_BUN_DECLARATION="$qa/node_modules/bun-types/index.d.ts"
export PLAYWRIGHT_BROWSERS_PATH="$qa/browsers"
node "$qa/node_modules/playwright-core/cli.js" install --no-shell chromium firefox
bun tests/vh-adlc/workstream/verify.ts "$qa/node_modules/playwright-core/index.mjs" "$qa/captures"
```

The aggregate verifier snapshots the checked-in candidate through both
marketplace catalogs, checks TypeScript and the launcher, builds the browser
and CLI bundles, and runs local tests and browser journeys. It uses disposable
browser profiles and explicit fixture-only certificate trust. Chromium runs the
full Playwright build so the fixture can load its profile trust store. The verifier checks
that no fixture connects to a real Claude session. Review the populated,
empty, stale, recovered, and restarted captures in both browser sizes.

Record the separate Mac rehearsals after obtaining the required access.

- With a distinct non-admin harness account, verify that it cannot traverse or
  change owner settings, installed code, runtime or socket, while the hub runs
  and after it stops. Exercise routine and requested bundles from that account.
  Verify the owner can copy each selected report and an unrelated account can
  neither traverse the exchange nor read a completed bundle.
- On an authorized disposable Mac, leave the hub and dashboard running with a
  report that will stay current across sleep. Verify that wake refresh restores
  both exact chat destinations without publishing or pairing again. Repeat
  across a short report cutoff and verify continuous elapsed time, the Stale
  label, readable questions and rejection of the old routes.
- Follow a disposable Claude Remote Control link from a signed-in browser and
  a disposable Codex link through the Mac app prompt. Verify the intended chat
  opens, then unpair it and confirm the old link fails. Inspect keyboard focus
  and readability at 200 percent browser zoom.

## Prototype reader

Run this from the vh-adlc checkout in a terminal on the Mac.

```sh
bun plugins/vh-adlc/scripts/workstream/cli.ts serve --demo
```

Open the loopback address printed by the command. Enter the printed username and
password in the browser prompt. The demo includes an active session, a blocker,
a question with copyable replies, and decisions attached to their sessions.
Stop the reader with Ctrl-C. Starting it again creates a new address and password.

## Read a local ledger

Create a rehearsal ledger from the repository fixtures and point the dashboard at it.

```sh
workstream_dir=$(mktemp -d)
workstream_cli=plugins/vh-adlc/scripts/workstream/cli.ts
workstream_fixtures=docs/internal/prototypes/workstream-page/fixtures
bun "$workstream_cli" init "$workstream_fixtures/ledger.md" \
  < "$workstream_fixtures/initial.json" > "$workstream_dir/ledger.md"
bun "$workstream_cli" serve --workstream queue-rehearsal --file "$workstream_dir/ledger.md"
```

From another terminal, use that same temporary directory to prepare the next ledger
revision. Install the prepared file only if publication succeeds. The open page picks
up the new revision at its next refresh.

```sh
bun "$workstream_cli" publish "$workstream_dir/ledger.md" \
  < "$workstream_fixtures/clear-startup-probe.json" > "$workstream_dir/next.md" &&
  mv "$workstream_dir/next.md" "$workstream_dir/ledger.md"
```

The publisher checks the expected revision and keeps the existing ledger text and
outcomes. Replaying the same batch returns identical Markdown. Use
`bun "$workstream_cli" read "$workstream_dir/ledger.md"` to see the typed snapshot.

## Read the live Mac workstream

```sh
bun plugins/vh-adlc/scripts/workstream/cli.ts serve \
  --workstream mac-workstream --github 'michielvha/vh-adlc#179' --markdown-ledger
```

Open the printed address and sign in with the per-run password. The dashboard reads
the issue's sub-sessions, open decisions and dated history. A question appears
inside a session when its issue number identifies one session. Other questions
appear in the workstream section. A copy button appears when the ledger gives
exact reply text. The page shows the issue's update time and the last GitHub check
separately. While the page is open, the reader checks GitHub at most once every
90 seconds. A failed check keeps the last valid data and marks it stale.

The public Mac ledger works without a GitHub token. For a private issue, set
`VH_ADLC_WORKSTREAM_TOKEN` to a fine-grained token with **Issues: read** for its
repository. Keep that token in the reader process.

For a ledger that already contains a structured snapshot, pass its configured ID
with `--workstream`. The reader gives a structured snapshot precedence over the
Markdown adapter. A ledger without a snapshot or the enabled Markdown format
shows the ledger link and its unavailable state.

The GitHub reader uses GET requests. The local publisher prepares Markdown for
the operator. Automatic GitHub publication from the status pass and CI/CD are
deferred.

## Open a chat or send a reply

Start Claude Code signed in, then add the exact Remote Control chat link and its name
to the dashboard command.

```sh
bun plugins/vh-adlc/scripts/workstream/cli.ts serve \
  --workstream mac-workstream --github 'michielvha/vh-adlc#179' --markdown-ledger \
  --claude-chat 'https://claude.ai/code/SESSION_ID' --chat-label 'macbook-vh-adlc' \
  --chat-link 'feature worker=https://claude.ai/code/WORKER_SESSION_ID'
```

The dashboard lists the choices in each owner question and marks the recorded
recommendation. Use **Open chat** to answer any choice in Claude. The link opens
the session. Repeat `--chat-link NAME=URL` for each additional session, using the
exact chat name from the ledger.

**Send reply** is available for any choice with exact reply text when the question
routes to the session configured by `--claude-chat`. Additional links let you open
their chats. Review the chat and reply in the confirmation dialog, then
choose **Send now**. The dashboard checks the current ledger again before sending
through the Claude Code CLI. A queue receipt means Claude accepted the message.
Subsequent approvals and work happen in that chat. [Claude Code CLI follow-ups](https://code.claude.com/docs/en/claude-code-on-the-web#send-follow-ups-from-the-cli)

If the ledger changed, refresh the dashboard and review the current choice. If
delivery is uncertain, check the chat before replying again. The reader keeps
local reservations for attempted sends across restarts and releases them only
after a confirmed rejection. Receipts contain no message text.

## Local verification

```sh
bun test tests/vh-adlc/workstream \
  docs/internal/prototypes/workstream-page/ledger.test.mjs
```

Run the browser journey with a local Playwright installation. Pass the absolute path
to its `playwright-core/index.mjs` and a directory for captures.

```sh
browser_qa=$(mktemp -d)
(cd "$browser_qa" && bun add playwright-core@1.65.1)
mkdir "$browser_qa/captures"
export PLAYWRIGHT_BROWSERS_PATH="$browser_qa/browsers"
bun "$browser_qa/node_modules/playwright-core/cli.js" install chromium firefox
bun tests/vh-adlc/workstream/browser-smoke.mjs \
  "$browser_qa/node_modules/playwright-core/index.mjs" "$browser_qa/captures"
```

The journey exercises the authenticated dashboard on desktop and phone viewports
against a disposable local ledger. It checks the **Needs you** filter, decision
history, copy controls, refresh after a bad read, and the empty state.
