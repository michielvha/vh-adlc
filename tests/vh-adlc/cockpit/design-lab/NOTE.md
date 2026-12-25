# Session Cockpit design lab

A lab for choosing the look of the Session Cockpit pane. It changes nothing in the plugin or the spec. The owner picks a variant first.

## What the spec asks the pane to do

From `docs/specs/session-cockpit.md` (Overview and AC-01, AC-02, AC-08): keep the chat in view and let the reader scan model, activity, context, cache, plan windows, the idle policy and the confirmed child agents. States are labelled in words, with colour as an optional cue. Every reading shows its source and age, and missing, estimated and stale readings stay distinguishable. Tree and timeline sit side by side when wide and stack when narrow.

## What is wrong today

Read from `plugins/vh-adlc-cockpit/panel.js`, `panel.css` and the Claude pane in `claude/hooks/register.js`.

| Area | Finding |
| --- | --- |
| Hierarchy | Eight equal tiles lead the pane. The one thing that needs a person, an agent waiting for permission, is small pale text inside the tree, below telemetry and policy. Nothing says "this chat needs you". |
| Density | Each tile repeats source and age, so metadata outweighs readings. The policy block spends more room on two unavailable options than on anything live. On Codex six of eight tiles read "Unavailable" with the same sentence. |
| Scanning | Context used and capacity are two numbers the reader must divide. Cache expiry is a full date to subtract from the clock. Plan windows are prose. There are no counts of agents by state, and tree and timeline list the same agents twice in different orders with no shared key. |
| States | Loading is a blank page until the first snapshot (up to 3 seconds). A binding failure is one bare sentence. A failed read reports "Open Session Cockpit from an active chat", which is not what happened. The empty chat gets two separate "no agents" lines. |
| Colour | Dark only: `color-scheme: dark` is fixed, so a light host shows a dark slab. State is carried by text colour alone (pale green, yellow, red, lilac). Stale and estimated readings look the same as fresh ones apart from one word. |
| Typography | One size and weight for label, value and metadata; the value is only bold. Numbers are not tabular, so they move as they tick. Session IDs are printed in full and wrap. |
| Motion | No motion is designed, yet `replaceChildren` rebuilds the whole pane every second. That flicker is the only movement, and it is unrelated to any change in the data. |
| Accessibility | The rebuild drops keyboard focus, text selection and any open disclosure each second. There is no focus style of its own. Timeline bars are hidden from assistive technology and the text beside them gives clock times but not order. Nothing announces a new permission wait. |
| Claude pane | A flat list of about 25 text lines, each "Label · value (source · age)". The desktop surface offers Box colours and borders, Text sizes and weights, Progress and Svg, and none are used. |

## The three variants

All three read the unchanged view model from `observeSession` and differ only in drawing. They share `tokens.css` (light and dark, checked by `contrast.mjs`), state icons that pair a shape with words, an in-place update that keeps focus, a skeleton for loading and a notice for binding failures.

| | A · Triage | B · Instruments | C · Ledger |
| --- | --- | --- | --- |
| Leads with | A headline state and the list of things that need a person | A status strip and four large readings | One status line, then aligned rows |
| Agents | One list: each row is the tree node and its timeline span | Tree and timeline side by side, with a time axis | Outline with state and elapsed time |
| History | Spans on the shared time axis | Spans on the shared time axis | Newest-first event log |
| Source and age | Tags on estimated or stale readings; the rest in a disclosure | Always visible under each tile | Always visible on every row |
| Counts | Sentence plus a segmented bar | Agents tile with bar and legend | Sentence |

## Variant D, the combined one

After reviewing A, B and C the owner asked for one variant that takes the best of each, with the rule that the cockpit is a per-session panel that only extends what the harness already shows.

| Part of D | Comes from | Notes |
| --- | --- | --- |
| Headline state, needs-attention list, agent rows that are tree node and timeline span at once | A | A's source disclosure is gone; every reading now carries its own source line. |
| Idle policy chooser (Observe selected, Keep warm and Compact when idle locked) with reasons | B | Unchanged. |
| Source and age under every reading | B | |
| Exact readings as ledger rows: model, tokens used of capacity, cache expiry time, cache read and cache written | C | |
| Not included | C's history log | The owner found it repeats the timeline. |
| Cut for scope | Alerts for plan windows | Plan windows are account-wide, so D lists them as readings and never raises them as something this chat needs. |

## Assumptions the owner should confirm

- Thresholds in `shared.js` (`limits`): context warns at 80% and turns critical at 95%, a plan window warns at 80%, cache expiry is mentioned under 2 minutes. The spec names none.
- "Waiting for you" as the headline when a child waits for permission.
- The Claude desktop pane can draw each variant with Box, Text, Progress and Svg, by the mod API types of this Claude Code build. That port is not in the lab.

## Run it

```bash
node tests/vh-adlc/cockpit/design-lab/serve.mjs        # loopback only, port 8979
node tests/vh-adlc/cockpit/design-lab/contrast.mjs     # token contrast, both themes
COCKPIT_PLAYWRIGHT_CORE=<path to playwright> node tests/vh-adlc/cockpit/design-lab/shots.mjs
```

`shots.mjs` runs Chromium and Firefox. It writes screenshots of every variant, theme, state and width to `/tmp/cockpit-lab-shots` and fails on a console error, horizontal overflow at 320 pixels, layout shift during live ticks, lost focus or an animation under reduced motion.
