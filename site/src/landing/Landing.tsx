import { useRef, useState } from 'react';
import {
  ArrowIcon, BookIcon, CheckIcon, CopyIcon, DocIcon, GateIcon, GitHubIcon, HandIcon, PauseIcon, PenIcon, PlayIcon, ReviewIcon, WrenchIcon,
} from '../icons';
import { Link } from '../router';
import { applyTheme } from '../theme';
import { useMountEffect } from '../useMountEffect';
import { Field } from './Field';
import { Laptop } from './Laptop';
import { motion, useMotionPaused } from './motion';

const repo = 'https://github.com/michielvha/vh-adlc';

const steps = [
  {
    status: 'draft', label: 'draft', name: 'Spec', icon: DocIcon,
    text: 'vh-adlc-spec writes the feature document: requirements, acceptance criteria and a test plan. An independent reviewer checks it, then you accept the scope.',
  },
  {
    status: 'planned', label: 'planned', name: 'Tasks', icon: GateIcon,
    text: 'vh-adlc-tasks breaks the accepted scope into ordered tasks small enough to commit one at a time, each with checks tied to the criteria.',
  },
  {
    status: 'in-progress', label: 'in progress', name: 'Implement and review', icon: ReviewIcon,
    text: 'vh-adlc-implement claims the feature on its branch and works through the tasks, tests first. vh-adlc-review reviews an exact commit independently.',
  },
  {
    status: 'complete', label: 'complete', name: 'Ship', icon: HandIcon,
    text: 'The binary checks the evidence and review state before complete. When you ask, vh-adlc-ship pushes the branch and opens the pull request. Merging is a separate request.',
  },
] as const;

const groups = [
  {
    name: 'Features', icon: DocIcon, tone: 'tone-blue',
    items: [
      ['vh-adlc-spec', 'Write or revise the feature document, or review it independently.'],
      ['vh-adlc-tasks', 'Break accepted scope into one-commit tasks.'],
      ['vh-adlc-implement', 'Claim the feature and work through its tasks, test first.'],
      ['vh-adlc-review', 'Review an exact commit independently.'],
      ['vh-adlc-ship', 'Push the branch and open the pull request. Never merges.'],
      ['vh-adlc-resume', 'Rebuild the state from the document and Git, then continue.'],
    ],
  },
  {
    name: 'Maintenance', icon: WrenchIcon, tone: 'tone-teal',
    items: [
      ['vh-adlc-triage', 'Verify a backlog against source and rank ready work.'],
      ['vh-adlc-maintenance', 'Sweep dependency and security work into one report.'],
      ['vh-adlc-audit', 'Keep findings in a ledger and reverify them.'],
      ['vh-adlc-investigate', 'Measure an issue or failure and report. Never fixes.'],
      ['vh-adlc-clean', 'Remove what killed runs left in the temp root.'],
    ],
  },
  {
    name: 'Documentation', icon: BookIcon, tone: 'tone-sky',
    items: [
      ['vh-adlc-docs-impact', 'Find docs affected by selected code changes.'],
      ['vh-adlc-docs-drift', 'Audit a corpus for accumulated drift.'],
      ['vh-adlc-docs-truth', 'Check factual claims against source.'],
      ['vh-adlc-diagram', 'Draw repository-grounded architecture diagrams.'],
    ],
  },
  {
    name: 'Writing and review', icon: PenIcon, tone: 'tone-indigo',
    items: [
      ['vh-adlc-blog', 'Draft and edit articles and product copy from project evidence.'],
      ['vh-adlc-seo', 'Assess search readiness from free sources and saved exports.'],
      ['vh-adlc-retro', 'Rank changes that would have prevented a session’s mistakes.'],
      ['vh-adlc-orchestrate', 'Coordinate a workstream of agent sessions.'],
    ],
  },
] as const;

const checks = [
  ['lint <doc>', 'Is the document well formed?'],
  ['fresh <doc>', 'Are its reviews current?'],
  ['gate <status> <doc>', 'May the document change to this status?'],
  ['next <doc>', 'What is the next step?'],
] as const;

const install = 'claude plugin marketplace add michielvha/vh-adlc\nclaude plugin install vh-adlc@vhco-tools';

function useHeroScroll(stage: React.RefObject<HTMLElement | null>) {
  useMountEffect(() => {
    const element = stage.current;
    if (!element) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const roomy = window.matchMedia('(min-width: 760px) and (min-height: 620px)');
    let frame = 0;
    const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
    const update = () => {
      frame = 0;
      const pinned = roomy.matches && !reduce.matches;
      element.dataset.mode = pinned ? 'pinned' : 'static';
      if (!pinned) {
        element.dataset.copy = 'shown';
        element.style.setProperty('--p', '1');
        element.style.setProperty('--e', '1');
        return;
      }
      const run = element.offsetHeight - window.innerHeight;
      const top = element.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, -top / Math.max(1, run)));
      element.dataset.copy = p > 0.42 ? 'hidden' : 'shown';
      element.style.setProperty('--p', p.toFixed(4));
      element.style.setProperty('--e', ease(p).toFixed(4));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    reduce.addEventListener('change', schedule);
    roomy.addEventListener('change', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      reduce.removeEventListener('change', schedule);
      roomy.removeEventListener('change', schedule);
    };
  });
}

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
    window.setTimeout(() => { setState('idle'); }, 2000);
  };
  return (
    <button type="button" className="copy-button" onClick={() => { void copy(); }} aria-label="Copy the install commands">
      {state === 'copied' ? <CheckIcon /> : <CopyIcon />}
      <span aria-live="polite">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Select and copy' : 'Copy'}</span>
    </button>
  );
}

export function Landing() {
  const stage = useRef<HTMLElement>(null);
  const paused = useMotionPaused();
  useHeroScroll(stage);
  useMountEffect(() => { applyTheme('dark'); document.title = 'vh-adlc: a development workflow for coding agents'; });

  const showSession = () => {
    const element = stage.current;
    if (!element) return;
    const target = element.dataset.mode === 'pinned'
      ? element.offsetTop + element.offsetHeight - window.innerHeight
      : element.querySelector('.laptop')?.getBoundingClientRect().top ?? 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = element.dataset.mode === 'pinned' ? target : window.scrollY + target - 80;
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    element.querySelector<HTMLElement>('.session-lines')?.focus({ preventScroll: true });
  };

  return (
    <div className="landing">
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="site-header">
        <Link to="/" className="brand" aria-label="vh-adlc home">
          <img src="/vhco.png" alt="" width={34} height={34} />
          <span>vh-adlc</span>
        </Link>
        <nav aria-label="Primary" className="site-nav">
          <a href="#loop">How it works</a>
          <a href="#operations">Operations</a>
          <a href="#install">Install</a>
          <Link to="/docs">Docs</Link>
        </nav>
        <div className="header-actions">
          <button
            type="button"
            className="ghost-icon"
            aria-pressed={paused}
            aria-label={paused ? 'Resume background motion' : 'Pause background motion'}
            onClick={() => { motion.setPaused(!paused); }}
          >
            {paused ? <PlayIcon /> : <PauseIcon />}
          </button>
          <a className="ghost-icon" href={repo} aria-label="vh-adlc on GitHub"><GitHubIcon /></a>
          <Link to="/docs/get-started/installation" className="button button-light button-small">Get started</Link>
        </div>
      </header>

      <main id="main">
        <section ref={stage} className="stage" data-mode="static" aria-labelledby="hero-title">
          <div className="stage-pin">
            <Field className="field" />
            <div className="stage-vignette" aria-hidden="true" />
            <div className="hero-copy">
              <p className="eyebrow"><span className="eyebrow-dot" aria-hidden="true" />Open source, Apache 2.0</p>
              <h1 id="hero-title">From first question <br className="hero-break" />to <em>reviewed</em> pull request.</h1>
              <p className="hero-lede">
                A development workflow for Codex, Claude Code and VS Code Local chat. One document holds
                the spec, plan and reviews, and a Go binary checks every status change.
              </p>
              <div className="hero-actions">
                <Link to="/docs/get-started/installation" className="button button-light">Get started <ArrowIcon /></Link>
                <button type="button" className="button button-dark" onClick={showSession}>See a session</button>
              </div>
            </div>
            <div className="scene">
              <Laptop />
            </div>
            <p className="scene-note">Sample session in an example repository. Output is abridged.</p>
          </div>
        </section>

        <section id="loop" className="section" aria-labelledby="loop-title">
          <div className="section-head">
            <p className="kicker">How it works</p>
            <h2 id="loop-title">One document, four statuses, a gate at each change.</h2>
            <p>
              A feature document holds the requirements, tasks, evidence and review history in your repository.
              Before a status changes, the vh-adlc binary checks that the document is ready for it. The agent runs
              the workflow; you accept the scope and decide when to ship.
            </p>
          </div>
          <ol className="steps">
            {steps.map(step => (
              <li key={step.status} className="step">
                <div className="step-top">
                  <span className="step-icon"><step.icon /></span>
                  <span className={`status-pill status-${step.status}`}>{step.label}</span>
                </div>
                <h3>{step.name}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <p className="section-link"><Link to="/docs/get-started/first-feature">Walk through your first feature <ArrowIcon /></Link></p>
        </section>

        <section className="section split" aria-labelledby="checks-title">
          <div className="section-head">
            <p className="kicker">Deterministic checks</p>
            <h2 id="checks-title">Questions with fixed answers.</h2>
            <p>
              The binary answers each question with one JSON object and an exit code. A failed or unavailable
              check is never reported as a pass, and the binary never fetches or changes the document itself.
            </p>
            <dl className="checks">
              {checks.map(([command, question]) => (
                <div key={command}><dt><code>{command}</code></dt><dd>{question}</dd></div>
              ))}
            </dl>
            <p className="section-link"><Link to="/docs/reference/cli">CLI reference <ArrowIcon /></Link></p>
          </div>
          <figure className="code-card">
            <pre><code><span className="c-prompt">$</span> vh-adlc gate complete docs/specs/status-json.md \{'\n'}    --plugin-pin {'<sha>'}{'\n'}{'{'}{'\n'}  <span className="c-key">"schema_version"</span>: 1,{'\n'}  <span className="c-key">"command"</span>: <span className="c-str">"gate"</span>,{'\n'}  <span className="c-key">"result"</span>: <span className="c-pass">"pass"</span>,{'\n'}  <span className="c-key">"knowledge"</span>: {'{ … }'},{'\n'}  <span className="c-key">"data"</span>: {'{ … }'},{'\n'}  <span className="c-key">"findings"</span>: []{'\n'}{'}'}{'\n'}<span className="c-dim"># exit 0: pass. 1 is fail; 3 is a malformed document.</span></code></pre>
            <figcaption>Abridged example output.</figcaption>
          </figure>
        </section>

        <section id="operations" className="section" aria-labelledby="operations-title">
          <div className="section-head">
            <p className="kicker">Operations</p>
            <h2 id="operations-title">More than features.</h2>
            <p>
              Describe the work and vh-adlc picks a procedure, or choose an operation yourself. Questions, diagnoses,
              documentation edits and small maintenance do not need a feature spec.
            </p>
          </div>
          <div className="groups">
            {groups.map(group => (
              <section key={group.name} className={`group ${group.tone}`} aria-label={group.name}>
                <h3><group.icon />{group.name}</h3>
                <ul>
                  {group.items.map(([name, text]) => (
                    <li key={name}><code>{name}</code><span>{text}</span></li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="section-link"><Link to="/docs/user-guides/workflows">All workflows and operations <ArrowIcon /></Link></p>
        </section>

        <section id="install" className="section install" aria-labelledby="install-title">
          <div className="section-head">
            <p className="kicker">Install</p>
            <h2 id="install-title">Runs in the clients you already use.</h2>
            <p>
              Install vh-adlc from the vhco-tools marketplace in Claude Code, the Codex desktop app or VS Code
              Local chat, then describe the work in a local repository. Host coverage varies by plugin version and
              operation, so check compatibility before choosing a client.
            </p>
            <div className="install-links">
              <Link to="/docs/get-started/installation">Installation guide <ArrowIcon /></Link>
              <Link to="/docs/reference/compatibility">Compatibility <ArrowIcon /></Link>
            </div>
          </div>
          <figure className="code-card install-card">
            <div className="code-card-bar">
              <span>Claude Code</span>
              <CopyButton text={install} />
            </div>
            <pre><code><span className="c-prompt">$</span> claude plugin marketplace add michielvha/vh-adlc{'\n'}<span className="c-prompt">$</span> claude plugin install vh-adlc@vhco-tools</code></pre>
            <figcaption>In Codex desktop, add the <code>michielvha/vh-adlc</code> marketplace under Plugins and install vh-adlc.</figcaption>
          </figure>
        </section>

        <section className="closing" aria-labelledby="closing-title">
          <h2 id="closing-title">Start with one feature.</h2>
          <p>Pick a change with a clear result and take it from spec to pull request.</p>
          <div className="hero-actions">
            <Link to="/docs/get-started/first-feature" className="button button-light">Your first feature <ArrowIcon /></Link>
            <a className="button button-dark" href={repo}><GitHubIcon /> View on GitHub</a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <Field className="field footer-field" intensity={0.7} />
        <div className="footer-inner">
          <div className="footer-brand">
            <img src="/vhco.png" alt="VH & Co" width={56} height={56} />
            <p className="footer-mark" aria-hidden="true">vh-adlc</p>
          </div>
          <nav aria-label="Footer" className="footer-nav">
            <Link to="/docs">Documentation</Link>
            <Link to="/docs/reference/compatibility">Compatibility</Link>
            <Link to="/docs/security/verifying-releases">Verifying releases</Link>
            <a href={repo}>GitHub</a>
          </nav>
          <p className="footer-legal">Released under the Apache License 2.0 by VH &amp; Co.</p>
        </div>
      </footer>
    </div>
  );
}
