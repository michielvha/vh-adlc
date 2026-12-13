import { activityLabels, observeSession } from './observe.js';

const panelId = 'session-cockpit';
const usageSource = 'Claude Code session usage';
const turnSource = 'Claude Code turn events';
const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const time = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });

function reading(value, source, observedAt, options) {
  return { value, source, observedAt, ...options };
}

function duration(ms) {
  if (ms === null) return 'Unavailable';
  const seconds = Math.floor(ms / 1_000);
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

function metricLine(metric) {
  let value = 'Unavailable';
  if (metric.key === 'planWindows' && metric.value) {
    value = metric.value.map((window) => `${window.name} ${number.format(window.usedPercent)}% used`).join(', ');
  } else if (metric.key === 'cacheExpiry' && metric.value !== null) {
    value = new Date(metric.value).toLocaleString();
  } else if (metric.unit === 'tokens' && metric.value !== null) {
    value = `${number.format(metric.value)} tokens`;
  } else if (metric.value !== null) {
    value = metric.value;
  }
  const details = [
    metric.estimated ? 'Estimated' : null,
    metric.status === 'stale' ? 'Stale' : null,
    metric.source ?? 'Source unknown',
    metric.ageMs === null ? 'Age unknown' : `${duration(metric.ageMs)} ago`,
    metric.reason,
  ].filter(Boolean);
  return `${metric.label} · ${value} (${details.join(' · ')})`;
}

function render({ Box, Text }, view, columns) {
  const text = (value) => Text({ children: [value] });
  if (view.binding.status !== 'bound') return text(view.binding.reason);
  const indentation = new Map([[view.binding.sessionId, -1]]);
  const tree = view.agents.map((agent) => {
    const depth = indentation.get(agent.parentId) + 1;
    indentation.set(agent.id, depth);
    return text(`${'  '.repeat(Math.min(depth, 4))}${agent.name} · ${activityLabels[agent.state]}`);
  });
  const timeline = view.agents.map((agent) => {
    const span = agent.elapsedMs === null
      ? 'Timing unavailable'
      : `${time.format(agent.startedAt)} to ${time.format(agent.endedAt)} · ${duration(agent.elapsedMs)}`;
    return text(`${agent.name} · ${span}`);
  });
  const activity = Box({
    flexDirection: columns >= 84 ? 'row' : 'column',
    columnGap: 4,
    children: [
      Box({ flexDirection: 'column', children: [text('Agent tree'), ...(tree.length ? tree : [text('No confirmed child agents.')])] }),
      Box({ flexDirection: 'column', children: [text('Timeline'), ...(timeline.length ? timeline : [text('No child activity yet.')])] }),
    ],
  });
  return Box({ flexDirection: 'column', children: [
    text(`Session ID ${view.binding.sessionId}`), text('Session telemetry'),
    ...view.telemetry.map((metric) => text(metricLine(metric))),
    text(`Idle policy · ${view.policy.selected}`),
    text(`Next action · ${view.policy.nextAction ?? 'None scheduled'}`),
    text(`Last result · ${view.policy.lastResult ?? 'No automatic actions'}`),
    text(`${view.policy.source} · ${duration(view.policy.ageMs)} ago`),
    ...view.policy.alternatives.flatMap(({ name, reason, manual }) =>
      [`${name} · Unavailable`, reason, manual].filter(Boolean).map(text)),
    activity,
  ] });
}

function clearWaiting(latest, event) {
  const waiting = latest.get(event.session_id)?.waiting;
  return waiting?.get(event.agent_id) === event.tool_name && waiting.delete(event.agent_id);
}

export function register(on) {
  const instanceId = crypto.randomUUID();
  const latest = new Map();

  on('session.start', async ($, event, next) => {
    await $.command.register({ name: panelId, description: 'Open the read-only Session Cockpit' });
    return next(event);
  });

  on('command.run', { command: panelId }, async ($) => {
    await $.ui.open({ id: panelId, title: 'Session Cockpit', closeOnEscape: true });
    return {};
  });

  on('turn.start', async ($, event, next) => {
    if (!event.agentId) {
      const id = await $.session.id();
      latest.set(id, { ...latest.get(id), activity: reading('running', turnSource, Date.now()) });
    }
    await $.ui.invalidate('ui.render');
    return next(event);
  });

  on('classic.PermissionRequest', async ($, event, next) => {
    const result = await next(event);
    if (!result?.decision && event.agent_id && event.session_id === await $.session.id()) {
      const state = latest.get(event.session_id) ?? {};
      const waiting = state.waiting ?? new Map();
      waiting.set(event.agent_id, event.tool_name);
      latest.set(event.session_id, { ...state, waiting });
      await $.ui.invalidate('ui.render');
    }
    return result;
  });

  on('classic.PermissionDenied', async ($, event, next) => {
    if (event.agent_id && event.session_id === await $.session.id() && clearWaiting(latest, event)) {
      await $.ui.invalidate('ui.render');
    }
    return next(event);
  });
  on('classic.PostToolUse', async ($, event, next) => {
    if (event.agent_id && event.session_id === await $.session.id() && clearWaiting(latest, event)) {
      await $.ui.invalidate('ui.render');
    }
    return next(event);
  });
  on('classic.PostToolUseFailure', async ($, event, next) => {
    if (event.agent_id && event.session_id === await $.session.id() && clearWaiting(latest, event)) {
      await $.ui.invalidate('ui.render');
    }
    return next(event);
  });

  on('turn.complete', async ($, event, next) => {
    const id = await $.session.id();
    const now = Date.now();
    const previous = latest.get(id) ?? {};
    if (event.agentId) {
      previous.waiting?.delete(event.agentId);
      const ended = previous.ended ?? new Map();
      ended.set(event.agentId, now);
      if (ended.size > 128) ended.delete(ended.keys().next().value);
      latest.set(id, { ...previous, ended });
    } else {
      latest.set(id, {
        ...previous, activity: reading('idle', turnSource, now),
        cacheRead: reading(event.usage?.cache_read_input_tokens, turnSource, now),
        cacheWrite: reading(event.usage?.cache_creation_input_tokens, turnSource, now),
      });
    }
    await $.ui.invalidate('ui.render');
    return next(event);
  });

  on('ui.render', { component: 'Pane' }, async ($, event, next) => {
    if (event.requestId !== panelId) return next(event);
    const elements = $.ui.resolve(event);
    const sessionId = await $.session.id();
    if (!sessionId) return render(elements, observeSession(null, null), event.props?.bodyColumns);
    const [model, usage, agents] = await Promise.allSettled([
      $.session.model(), $.session.usage(), $.agent.list(),
    ]);
    const activeId = await $.session.id();
    const now = Date.now();
    const state = latest.get(sessionId) ?? {};
    const binding = { host: 'claude', instanceId, sessionId, generation: 1 };
    const usageData = usage.status === 'fulfilled' ? usage.value : null;
    const context = usageData?.context;
    const limits = usageData?.rateLimits?.map((row) => ({
      name: row.kind === 'five_hour' ? '5-hour window' : row.kind === 'seven_day' ? '7-day window' : row.kind,
      usedPercent: row.percentUsed, resetAt: Date.parse(row.resetsAt),
    }));
    const children = agents.status === 'fulfilled' ? agents.value.map((agent) => {
      const status = agent.status === 'killed' ? 'stopped' : agent.status;
      const waiting = state.waiting?.has(agent.id) && ['running', 'waiting'].includes(status);
      return {
        host: 'claude', instanceId, rootSessionId: sessionId,
        id: agent.id, parentId: agent.parentId ?? sessionId, name: agent.name ?? agent.type,
        state: waiting ? 'waiting-permission' : status, startedAt: agent.startTime,
        observedAt: now, endedAt: state.ended?.get(agent.id),
      };
    }) : [];
    const active = { ...binding, sessionId: activeId, boundAt: now, expiresAt: now + 30_000 };
    const snapshot = { binding, capturedAt: now, children, telemetry: {
      model: reading(model.status === 'fulfilled' ? model.value : null, 'Claude Code session model', now),
      activity: state.activity,
      contextUsed: reading(context?.tokens, usageSource, now),
      contextCapacity: reading(context?.window, usageSource, now),
      cacheRead: state.cacheRead, cacheWrite: state.cacheWrite,
      cacheExpiry: reading(usageData?.promptCache?.expiresAt, usageSource, now, { estimated: true }),
      planWindows: reading(limits, usageSource, now),
    } };
    return render(elements, observeSession(active, snapshot, now), event.props?.bodyColumns);
  });
}
