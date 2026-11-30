# Mac Workstreams dashboard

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
bun "$workstream_cli" serve --workstream stackweaver-rehearsal --file "$workstream_dir/ledger.md"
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
