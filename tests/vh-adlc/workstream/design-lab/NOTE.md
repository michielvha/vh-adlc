# Workstream dashboard design lab

A lab for the owner's workstream page. It changes no plugin file and no spec. Four designs render the same
`DashboardView` that `reader.ts` serves at `/api/snapshot`, built by the shipped ledger code from `demo.ts`,
the rehearsal fixtures and two larger sample workstreams in `scenarios.ts`. The shipped dashboard runs
beside them, unchanged, on the same data.

```sh
bun tests/vh-adlc/workstream/design-lab/serve.ts          # http://127.0.0.1:8982/, opens the combined design
bun tests/vh-adlc/workstream/design-lab/shots.ts <playwright-core entry> http://127.0.0.1:8982 <output directory>
```

`/lab` lists every design in every scenario. The server sends the same Content-Security-Policy as the
reader, so the designs use no inline style or script.

## What is wrong today

The design intent is in `docs/internal/analysis/workstream-page-concept.md`: the owner should answer three
questions in one visit, "what is moving, what is blocked, and what do I need to decide", with sessions
grouped "by what the owner needs to see: waiting for you, blocked elsewhere, active and finished", and
every state readable without colour. Measured against that, on the busy sample (16 sessions, 3 questions):

- **Hierarchy.** The largest thing on the page is the workstream name. The decisions, which are the reason
  to open the page, sit inside collapsed session rows. Only the first question is open; the other two are
  one amber line each. The Queue summary panel comes before them and names one blocker and one next step.
- **Grouping.** The concept asks for four groups. The page is one flat list with filter buttons, so "what
  is blocked" means reading sixteen status pills down the right edge or changing the filter and losing the rest.
- **Density.** Every row has the same weight and height, finished work included. Four finished rows take as
  much room as four blocked ones. What a blocked session waits on is hidden until the row is opened.
- **Scanning.** The eye has to travel from the name on the left to the pill on the far right on a
  1366 pixel screen. Counts in the header are small grey text. A blocker with no session behind it prints
  its raw ID ("guide-scope Guide scope decision").
- **The canvas.** The branch has no canvas: neither spec nor concept nor code draws one, and the page is a
  list in a panel. The data for one is already there. Blockers name other sessions and questions name the
  session they hold up, but the page never draws that, so the owner cannot see that one answer frees a
  chain of three sessions.
- **States.** Stale, unavailable and legacy are one sentence of grey text under the title. There is no
  loading state beyond "Reading workstream…", no empty state for a snapshot without sessions, and a failed
  or unknown session looks like any other row. A session checked 47 minutes before the report looks as
  current as one checked 4 minutes before. An answer that was sent but not confirmed shows nowhere unless
  its row is opened.
- **Colour.** Dark only (`color-scheme: dark`), so a light system setting is ignored. Blocked and failed
  share one red, and every state pill uses the same dot, so only the word tells two states apart.
- **Typography.** A 52 pixel title, then almost everything else between 13 and 16 pixels in three greys.
  Question titles are the same size as session names. Dates are absolute ("Dec 25, 2026, 3:42 AM"), so
  the owner has to work out how old each fact is.
- **Motion.** None, which is safe. The page also redraws rows on a changed report without telling the
  owner what changed.
- **Accessibility.** Contrast and focus rings are sound and filters use `aria-pressed`. The full last-check
  time is a hover tooltip on an element with `role="img"`, the copy confirmation inserts a line that moves
  the rows under it, and history is split between the summary panel, each row and a panel at the bottom.

## The designs

Shared by all four: light and dark tokens with a measured AA contrast on every text and background pair,
a state vocabulary of icon plus word plus colour (failed and unknown have their own icons), relative times
with the exact time on hover, a flag on rows checked long before the report, raw text rendering of every
report field, the reader's 15 second refresh, and redraw only when the report changes.

- **A. Brief** (`variants/a.ts`). A reading page in the order of the three questions: the summary
  sentence, four counts, every decision in full with its exact replies, then blocked work with what it
  waits on as chips, running work as lines, finished work folded away. History is a timeline in a side
  rail. No canvas beyond the page itself.
- **B. Board** (`variants/b.ts`). Four lanes by what the work needs, a proportional strip above them and a
  detail pane beside them. The first decision is selected on arrival. On a narrow screen lanes stack and
  detail opens in a dialog.
- **C. Map** (`variants/c.ts`, `graph.ts`). The canvas is a dependency graph: your decisions on the left,
  arrows to the sessions they hold up and on to what those unblock. Boxes are buttons, arrows are drawn
  from measured positions, and on a phone the same graph runs top to bottom with arrows in the margin.
  Sessions outside any chain are listed below.
- **D. Desk** (`variants/d.ts`), the combined design and the default view. From A: decisions in full and
  first, the summary sentence, the four counts as links and the history rail. From C: the dependency canvas
  in place of a blocked list. From B: compact cards for work that waits on nothing, and detail on demand
  for any session.

## Checks

`shots.ts` captures every design in both themes at 390, 1366 and 1920 pixels across the busy, demo,
rehearsal, quiet, empty, legacy, stale, error and loading scenarios. It fails on a text contrast under
4.5:1 (3:1 for large text), a control under 24 pixels, sideways scrolling, a layout shift above 0.02 after
first paint or when the report arrives, a keyboard stop without a 2 pixel focus ring, a console error, or
an animation running under `prefers-reduced-motion`.
