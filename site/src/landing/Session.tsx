// A sample session shown on the laptop screen. Example repository, abridged output.

type Status = 'draft' | 'planned' | 'in-progress' | 'complete';

interface Line {
  kind: 'prompt' | 'shell' | 'out' | 'detail';
  text: string;
  status?: Status;
  ok?: boolean;
  /** Short form for narrow screens; lines without one are left out there, so about ten remain. */
  compact?: string;
}

const lines: Line[] = [
  { kind: 'prompt', text: '/vh-adlc:vh-adlc-spec Add a --json option to the status command', compact: '/vh-adlc-spec Add status --json' },
  { kind: 'out', text: 'No feature document exists for this change yet.' },
  { kind: 'out', text: 'Drafted docs/specs/status-json.md', status: 'draft', compact: 'Drafted docs/specs/status-json.md' },
  { kind: 'detail', text: 'Owner summary, scope, design, 6 acceptance criteria, test plan' },
  { kind: 'out', text: 'Independent spec review: 2 should-fix, 1 nit. One revision answers them.' },
  { kind: 'prompt', text: 'The scope looks right. Accept it.', compact: 'Accept the scope.' },
  { kind: 'shell', text: 'vh-adlc gate planned docs/specs/status-json.md' },
  { kind: 'out', text: 'result: pass', status: 'planned', compact: 'gate planned: pass' },
  { kind: 'prompt', text: '/vh-adlc:vh-adlc-tasks' },
  { kind: 'out', text: '5 one-commit tasks added, each tied to its acceptance criteria.' },
  { kind: 'prompt', text: '/vh-adlc:vh-adlc-implement', compact: '/vh-adlc-implement' },
  { kind: 'out', text: 'Claimed the feature on feat/status-json', status: 'in-progress', compact: 'Claimed on feat/status-json' },
  { kind: 'out', text: 'Task 1: test written first, watched failing, now passing', ok: true },
  { kind: 'out', text: 'Task 2: text output stays the default', ok: true },
  { kind: 'out', text: 'Tasks 3 to 5 committed; required checks pass', ok: true },
  { kind: 'prompt', text: '/vh-adlc:vh-adlc-review' },
  { kind: 'out', text: 'Independent review of 4f2c9a1: 6 of 6 criteria met', compact: 'Review: 6 of 6 criteria met' },
  { kind: 'shell', text: 'vh-adlc gate complete docs/specs/status-json.md' },
  { kind: 'out', text: 'result: pass', status: 'complete', compact: 'gate complete: pass' },
  { kind: 'prompt', text: 'Ship it.', compact: 'Ship it.' },
  { kind: 'out', text: 'Pushed feat/status-json and opened the pull request. Merging stays with you.', compact: 'Pull request opened. Merge is yours.' },
];

const statusLabel: Record<Status, string> = { draft: 'draft', planned: 'planned', 'in-progress': 'in progress', complete: 'complete' };

export function Session() {
  const count = lines.length;
  return (
    <div className="session">
      <div className="session-bar" aria-hidden="true">
        <span className="session-dots"><i /><i /><i /></span>
        <span className="session-title">example-cli <b>feat/status-json</b></span>
        <span className="session-host">agent session</span>
      </div>
      <ol className="session-lines" tabIndex={-1} aria-label="Sample vh-adlc session in an example repository">
        {lines.map((line, index) => (
          <li
            key={index}
            className={`session-line is-${line.kind}${line.compact ? '' : ' wide-only'}`}
            style={{ '--at': (0.42 + (index / count) * 0.5).toFixed(3) } as React.CSSProperties}
          >
            <span className="session-mark" aria-hidden="true">{line.kind === 'prompt' ? '>' : line.kind === 'shell' ? '$' : line.kind === 'detail' ? ' ' : '·'}</span>
            <span className="session-text">
              <span className="wide-text">{line.text}</span>
              <span className="compact-text" aria-hidden="true">{line.compact ?? line.text}</span>
            </span>
            {line.status && <span className={`session-status status-${line.status}`}>{statusLabel[line.status]}</span>}
            {line.ok && <span className="session-ok"><span aria-hidden="true">✓</span><span className="sr-only">passed</span></span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
