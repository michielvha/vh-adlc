import { useRef, useState } from 'react';
import { ArrowIcon, CheckIcon, CopyIcon, GitHubIcon, PauseIcon, PlayIcon } from '../icons';
import { Link } from '../router';
import { applyTheme } from '../theme';
import { useMountEffect } from '../useMountEffect';
import { Field } from './Field';
import { Laptop } from './Laptop';
import { motion, useMotionPaused } from './motion';

const repo = 'https://github.com/michielvha/vh-adlc';
const install = 'claude plugin marketplace add michielvha/vh-adlc\nclaude plugin install vh-adlc@vhco-tools';
const sections = [['how', 'How it works'], ['checks', 'Checks'], ['operations', 'Operations']] as const;

/** Drives the pinned hero: progress, the figure's travel and the pointer tilt, as CSS variables. */
function useHeroTrack(track: React.RefObject<HTMLDivElement | null>) {
  useMountEffect(() => {
    const element = track.current;
    if (!element) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const roomy = window.matchMedia('(min-width: 768px) and (min-height: 620px)');
    const figure = element.querySelector<HTMLElement>('.hero-figure');
    let frame = 0;
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    const smoothstep = (a: number, b: number, v: number) => {
      const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };
    const update = () => {
      frame = 0;
      const pinned = roomy.matches && !reduce.matches;
      element.dataset.mode = pinned ? 'pinned' : 'static';
      if (!pinned || !figure) {
        for (const [name, value] of [['--p', '1'], ['--lin', '1'], ['--delta', '0px'], ['--run', '0'], ['--tx', '0'], ['--ty', '0']]) element.style.setProperty(name, value);
        element.dataset.copy = 'shown';
        element.dataset.end = '';
        return;
      }
      const run = element.offsetHeight - window.innerHeight;
      const lin = Math.min(1, Math.max(0, -element.getBoundingClientRect().top / Math.max(1, run)));
      const p = smoothstep(0.03, 0.9, lin);
      // Travel so the open lid ends centred below the navigation bar.
      const width = figure.offsetWidth;
      const nav = 64;
      const lid = width * 0.661;
      const target = nav + Math.max(12, (window.innerHeight - nav - lid) / 2) - width * 0.0074;
      const delta = target - figure.offsetTop;
      tilt.x += (tilt.tx - tilt.x) * 0.12;
      tilt.y += (tilt.ty - tilt.y) * 0.12;
      element.style.setProperty('--lin', lin.toFixed(4));
      element.style.setProperty('--p', p.toFixed(4));
      element.style.setProperty('--run', String(run));
      element.style.setProperty('--delta', `${delta.toFixed(1)}px`);
      element.style.setProperty('--tx', tilt.x.toFixed(3));
      element.style.setProperty('--ty', tilt.y.toFixed(3));
      element.dataset.copy = lin > 0.31 ? 'hidden' : 'shown';
      if (p > 0.98) element.dataset.end = ''; else delete element.dataset.end;
      if (Math.abs(tilt.tx - tilt.x) > 0.002 || Math.abs(tilt.ty - tilt.y) > 0.002) schedule();
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || reduce.matches || motion.isPaused()) return;
      tilt.tx = (event.clientX / window.innerWidth) * 2 - 1;
      tilt.ty = (event.clientY / window.innerHeight) * 2 - 1;
      schedule();
    };
    const pause = () => { tilt.tx = 0; tilt.ty = 0; schedule(); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pointermove', move, { passive: true });
    reduce.addEventListener('change', schedule);
    roomy.addEventListener('change', schedule);
    const unsubscribe = motion.subscribe(pause);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pointermove', move);
      reduce.removeEventListener('change', schedule);
      roomy.removeEventListener('change', schedule);
      unsubscribe();
    };
  });
}

/** Marks the navigation link of the section in view, and makes the bar solid once scrolled. */
function useNavigationState(setCurrent: (id: string | null) => void, setSolid: (solid: boolean) => void) {
  useMountEffect(() => {
    const onScroll = () => { setSolid(window.scrollY > 8); };
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) setCurrent(visible[0].target.id);
      else if (window.scrollY < window.innerHeight) setCurrent(null);
    }, { rootMargin: '-45% 0px -45% 0px' });
    for (const [id] of sections) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener('scroll', onScroll); };
  });
}

function CopyButton({ text, label }: { text: string; label: string }) {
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
    <button type="button" className="btn btn-secondary btn-sm copy-button" onClick={() => { void copy(); }} aria-label={label}>
      {state === 'copied' ? <CheckIcon /> : <CopyIcon />}
      <span aria-live="polite">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Select and copy' : 'Copy'}</span>
    </button>
  );
}

const statuses = ['draft', 'planned', 'in-progress', 'complete'] as const;
const statusLabel = { draft: 'draft', planned: 'planned', 'in-progress': 'in progress', complete: 'complete' } as const;

/** The feature document before and after the loop, with the complete gate's answer. */
function StatusIllustration() {
  const [done, setDone] = useState(false);
  const status = done ? 'complete' : 'draft';
  const criteria = [
    'status --json prints one JSON object',
    'Text output stays the default',
    'Invalid flags exit with code 2',
  ];
  return (
    <div className="demo" data-on={done}>
      <div className="switch-row">
        <span className="switch-side" data-active={!done}>Draft</span>
        <button type="button" role="switch" aria-checked={done} aria-label="Show the completed feature" className="switch" onClick={() => { setDone(!done); }}>
          <span className="switch-track"><span className="switch-thumb" /></span>
        </button>
        <span className="switch-side" data-active={done}>Complete</span>
      </div>
      <p className="demo-desc" aria-live="polite">
        {done
          ? 'Every criterion has evidence, the review covers the final commit, and the gate passes.'
          : 'A draft holds the requirements. The gate to complete fails until the work and its evidence exist.'}
      </p>
      <div className="demo-stage">
        <div className="demo-menubar" aria-hidden="true">
          <span><b>example-cli</b> docs/specs/status-json.md</span>
          <span className="mono">vh-adlc</span>
        </div>
        <div className="demo-desk">
          <section className="demo-win" aria-label="Feature document">
            <div className="demo-titlebar"><i /><i /><i /><span>status-json.md</span></div>
            <div className="demo-body">
              <p className="mono demo-front">status: <span className={`status-pill status-${status}`}>{statusLabel[status]}</span></p>
              <p className="demo-heading">Acceptance criteria</p>
              <ul className="demo-criteria">
                {criteria.map(item => (
                  <li key={item}>
                    <span className="demo-box" data-checked={done} aria-hidden="true">{done ? <CheckIcon /> : null}</span>
                    <span>{item}</span>
                    <span className="sr-only">{done ? 'met, with evidence' : 'not yet met'}</span>
                  </li>
                ))}
              </ul>
              <p className="demo-heading">Review</p>
              <p className="demo-review">{done ? 'Implementation review of 4f2c9a1: 3 of 3 criteria met' : 'Spec review: current. Implementation review: none yet.'}</p>
            </div>
          </section>
          <section className="demo-win" aria-label="Gate result">
            <div className="demo-titlebar"><i /><i /><i /><span>Terminal</span></div>
            <pre className="demo-term"><code><span className="c-prompt">$</span> vh-adlc gate complete docs/specs/status-json.md{'\n'}{done
              ? <><span className="c-key">result</span>: <span className="c-pass">pass</span>{'\n'}<span className="c-dim">exit 0</span></>
              : <><span className="c-key">result</span>: <span className="c-fail">fail</span>{'\n'}<span className="c-dim">  tasks are not all done{'\n'}  criteria have no evidence{'\n'}  no current implementation review{'\n'}exit 1</span></>}</code></pre>
          </section>
          <div className="demo-meters" aria-hidden="true">
            {statuses.map((item, index) => (
              <div key={item} className="demo-meter" data-lit={done || index === 0}>
                <span>{statusLabel[item]}</span>
                <i />
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="note demo-note">Interactive illustration. Gate output is paraphrased.</p>
    </div>
  );
}

export function Landing() {
  const track = useRef<HTMLDivElement>(null);
  const paused = useMotionPaused();
  const [current, setCurrent] = useState<string | null>(null);
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  useHeroTrack(track);
  useNavigationState(setCurrent, setSolid);
  useMountEffect(() => { applyTheme('dark'); document.title = 'vh-adlc: a development workflow for coding agents'; });

  const showSession = () => {
    const element = track.current;
    if (!element) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = element.dataset.mode === 'pinned'
      ? element.offsetTop + element.offsetHeight - window.innerHeight
      : window.scrollY + (element.querySelector('.hero-figure')?.getBoundingClientRect().top ?? 0) - 72;
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    element.querySelector<HTMLElement>('.session-lines')?.focus({ preventScroll: true });
  };

  const navLinks = sections.map(([id, label]) => (
    <a key={id} href={`#${id}`} aria-current={current === id ? 'true' : undefined} onClick={() => { setMenu(false); }}>{label}</a>
  ));

  return (
    <div className="landing">
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="nav" data-solid={solid || menu ? '' : undefined}>
        <div className="nav-inner">
          <Link to="/" className="nav-brand" aria-label="vh-adlc home">
            <img src="/vhco.png" alt="" width={28} height={28} />
            <span>vh-adlc</span>
          </Link>
          <nav aria-label="Primary" className="nav-links">
            {navLinks}
            <Link to="/docs">Docs</Link>
          </nav>
          <div className="nav-end">
            <button
              type="button"
              className="motion-btn"
              aria-pressed={paused}
              aria-label={paused ? 'Resume background motion' : 'Pause background motion'}
              onClick={() => { motion.setPaused(!paused); }}
            >
              {paused ? <PlayIcon /> : <PauseIcon />}
            </button>
            <Link to="/docs/get-started/installation" className="btn btn-primary btn-sm nav-cta">Get started</Link>
            <button type="button" className="menu-btn" aria-expanded={menu} aria-controls="mobile-menu" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => { setMenu(!menu); }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                {menu ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}
              </svg>
            </button>
          </div>
        </div>
        {menu && (
          <nav id="mobile-menu" aria-label="Menu" className="nav-mobile">
            {navLinks}
            <Link to="/docs">Docs</Link>
            <a href={repo}>GitHub</a>
          </nav>
        )}
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div ref={track} className="hero-track" data-mode="static">
            <div className="hero-sticky">
              <Field variant="curtains" className="hero-pixels" />
              <div className="hero-copy">
                <h1 id="hero-title" className="hero-title">
                  <span className="hero-line"><span>From first question <span className="chips" aria-hidden="true">
                    <span className="chip chip-light"><DocGlyph /></span>
                    <span className="chip chip-white"><GateGlyph /></span>
                    <span className="chip chip-dark"><MergeGlyph /></span>
                  </span></span></span>
                  <span className="hero-line"><span>to reviewed pull request.</span></span>
                </h1>
                <p className="hero-sub">
                  A development workflow for Codex, Claude Code and VS Code Local chat. One document
                  holds the spec, plan and reviews; a Go binary checks every status change.
                </p>
                <div className="hero-actions">
                  <Link to="/docs/get-started/installation" className="btn btn-primary hero-cta">Get started <ArrowIcon className="hero-arrow" /></Link>
                  <button type="button" className="btn btn-secondary" onClick={showSession}>See a session</button>
                </div>
              </div>
              <figure className="hero-figure">
                <Laptop />
                <figcaption className="hero-footnote">Sample session in an example repository. Output is abridged.</figcaption>
              </figure>
            </div>
          </div>

          <div id="how" className="container how">
            <h2 className="how-title">One document, four statuses. <span className="dim">A gate at every change.</span></h2>
            <StatusIllustration />
          </div>
        </section>

        <section id="checks" className="section checks" aria-labelledby="checks-title">
          <Field variant="beam" className="checks-light" />
          <div className="container">
            <header className="section-head">
              <h2 id="checks-title" className="h2">What the binary checks.<br /><span className="dim">Questions with fixed answers.</span></h2>
              <p className="lede">
                Each check answers one question with one JSON object and an exit code. A failed or unavailable
                check is never reported as a pass, and the binary never changes the document itself.
              </p>
            </header>
            <figure className="cli-panel">
              <div className="demo-menubar" aria-hidden="true"><span><b>Terminal</b> example-cli</span><span className="mono">exit 0</span></div>
              <div className="cli-grid">
                <dl className="cli-questions">
                  {[
                    ['lint <doc>', 'Is the document well formed?'],
                    ['fresh <doc>', 'Are its reviews current?'],
                    ['gate <status> <doc>', 'May the document change to this status?'],
                    ['next <doc>', 'What is the next step?'],
                  ].map(([command, question]) => (
                    <div key={command}><dt><code>vh-adlc {command}</code></dt><dd>{question}</dd></div>
                  ))}
                </dl>
                <pre className="cli-json"><code><span className="c-prompt">$</span> vh-adlc gate complete docs/specs/status-json.md{'\n'}{'{'}{'\n'}  <span className="c-key">"schema_version"</span>: 1,{'\n'}  <span className="c-key">"command"</span>: <span className="c-str">"gate"</span>,{'\n'}  <span className="c-key">"result"</span>: <span className="c-pass">"pass"</span>,{'\n'}  <span className="c-key">"knowledge"</span>: {'{ … }'},{'\n'}  <span className="c-key">"data"</span>: {'{ … }'},{'\n'}  <span className="c-key">"findings"</span>: []{'\n'}{'}'}</code></pre>
              </div>
            </figure>
            <p className="note">Abridged example output. Every command except settings read, env and clean also takes --plugin-pin.</p>
            <ol className="steps">
              {[
                ['Specify', 'One document holds the requirements, acceptance criteria and test plan, in your repository.', 'specify'],
                ['Gate', 'Before a status changes, the binary checks that the document is ready for it.', 'gate'],
                ['Review', 'Independent reviewers check the spec and then an exact commit of the implementation.', 'review'],
              ].map(([title, body, glyph], index) => (
                <li key={title} className="step">
                  <span className="step-bar" aria-hidden="true" />
                  <div className={`step-glyph glyph-${glyph}`} aria-hidden="true">{Array.from({ length: 40 }, (_, i) => <i key={i} />)}</div>
                  <span className="step-n">0{index + 1}</span>
                  <h3>{title}</h3>
                  <p className="step-body">{body}</p>
                </li>
              ))}
            </ol>
            <p className="aside">The agent runs the workflow. You accept the scope and decide when to ship. <Link to="/docs/get-started/first-feature">Your first feature <ArrowIcon /></Link></p>
          </div>
        </section>

        <section id="operations" className="section operations" aria-labelledby="operations-title">
          <div className="container">
            <div className="ops-layout">
              <header className="section-head">
                <h2 id="operations-title" className="h2">Operations.<br /><span className="dim">More than features.</span></h2>
                <p className="lede">
                  Describe the work and vh-adlc picks a procedure, or choose an operation yourself. Questions,
                  diagnoses, documentation edits and small maintenance do not need a feature spec.
                </p>
                <p className="ops-more"><Link to="/docs/user-guides/workflows">All workflows and operations <ArrowIcon /></Link></p>
              </header>
              <div className="card-wrap">
                <Field variant="halo" className="card-halo" />
                <div className="card">
                  <div className="card-head">
                    <span className="tag">Claude Code</span>
                    <p className="card-amount"><span className="card-big">Install</span><span className="card-term">in two commands</span></p>
                  </div>
                  <div className="cmd-box">
                    <pre><code><span className="c-prompt">$</span> claude plugin marketplace add michielvha/vh-adlc{'\n'}<span className="c-prompt">$</span> claude plugin install vh-adlc@vhco-tools</code></pre>
                    <CopyButton text={install} label="Copy the install commands" />
                  </div>
                  <ul className="perks">
                    {['Features from spec to pull request', 'Triage, maintenance, audits and investigations', 'Documentation impact, drift and truth reviews', 'Diagrams, articles, SEO and retrospectives'].map(item => (
                      <li key={item}><CheckIcon className="perk-check" /><span>{item}</span></li>
                    ))}
                  </ul>
                  <p className="card-ask">Codex desktop and VS Code Local chat install from the same marketplace. Host coverage varies by plugin version and operation.</p>
                  <Link to="/docs/get-started/installation" className="btn btn-primary card-btn">Installation guide</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section closing" aria-labelledby="closing-title">
          <Field variant="halo" className="closing-light" />
          <div className="container closing-inner">
            <h2 id="closing-title" className="closing-title">Take one feature from spec to pull request</h2>
            <p className="closing-sub">Pick a change with a clear result. vh-adlc keeps the requirements, evidence and reviews together while the agent works.</p>
            <div className="hero-actions">
              <Link to="/docs/get-started/first-feature" className="btn btn-primary hero-cta">Your first feature <ArrowIcon className="hero-arrow" /></Link>
              <a className="btn btn-secondary" href={repo}>View on GitHub</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="foot">
        <Field variant="trail" className="foot-canvas" />
        <div className="foot-fade" aria-hidden="true" />
        <div className="container">
          <div className="foot-top">
            <div className="foot-brand">
              <Link to="/" className="foot-logo"><img src="/vhco.png" alt="" width={36} height={36} /><span>vh-adlc</span></Link>
              <p>A development workflow for coding agents, from first question to reviewed pull request.</p>
            </div>
            <div className="foot-cols">
              <div>
                <p className="foot-col-title">Product</p>
                <ul>
                  <li><a href="#how">How it works</a></li>
                  <li><a href="#checks">Checks</a></li>
                  <li><a href="#operations">Operations</a></li>
                </ul>
              </div>
              <div>
                <p className="foot-col-title">Docs</p>
                <ul>
                  <li><Link to="/docs/get-started/installation">Install</Link></li>
                  <li><Link to="/docs/user-guides/workflows">Workflows</Link></li>
                  <li><Link to="/docs/reference/cli">CLI reference</Link></li>
                  <li><Link to="/docs/reference/compatibility">Compatibility</Link></li>
                </ul>
              </div>
              <div>
                <p className="foot-col-title">Project</p>
                <ul>
                  <li><a href={repo}><GitHubIcon className="foot-gh" /> GitHub</a></li>
                  <li><a href={`${repo}/releases`}>Releases</a></li>
                  <li><Link to="/docs/security/verifying-releases">Verifying releases</Link></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="foot-bar">
            <span>© 2026 VH &amp; Co</span>
            <span>Apache License 2.0</span>
          </div>
        </div>
        <div className="foot-stage" aria-hidden="true">
          <img src="/vhco.png" alt="" width={96} height={96} />
        </div>
      </footer>
    </div>
  );
}

function DocGlyph() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3h7l5 5v13H7z" /><path d="M10 13h6M10 17h4" /></svg>;
}
function GateGlyph() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
}
function MergeGlyph() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="12" r="2" /><path d="M6 7v10M6 7c0 4 4 5 10 5" /></svg>;
}
