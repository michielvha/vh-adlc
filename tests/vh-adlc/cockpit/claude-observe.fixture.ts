import { expect, test } from 'claude-code/testing';

const PANE = { plugin: 'vh-adlc-cockpit', component: 'Pane', surface: 'desktop',
  requestId: 'session-cockpit', viewport: { columns: 60, rows: 24 }, props: {
    title: 'Session Cockpit', isFocused: true, bodyColumns: 42, placement: 'inline',
    scroll: { offset: 0, bodyRows: 14 }, view: {},
  },
} as const;

test('native pane launch reads live-surface metadata and clears the previous selection', async ($, on) => {
  let id = 'disposable-a';
  let switchDuringRead = false;
  on('command.register', () => ({ value: undefined }));
  on('ui.open', () => ({ value: { isPlaced: true } }));
  on('session.start', () => ({ cwd: '/work' }));
  on('session.id', () => ({ value: id }));
  on('session.model', () => ({ value: id === 'disposable-a' ? 'model-a' : 'model-b' }));
  on('session.usage', () => ({ value: {
    startedAt: 0, context: { window: 200000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 15 }],
  } }));
  on('agent.list', () => {
    if (switchDuringRead) id = 'disposable-b';
    return { value: id === 'disposable-a' ? [{ id: 'check-a', type: 'child-a', status: 'running', startTime: 0 }] : [] };
  });
  await $.session.start({ cwd: '/work', surface: 'desktop', isInteractive: true });
  await $.command.run({ command: 'session-cockpit', args: '' });
  const a = await $.ui.mount(PANE);
  expect(await a.find({ type: 'Text', text: 'Session ID disposable-a' })).toBeDefined();
  expect(await a.find({ type: 'Text', text: /Context capacity.*200,000 tokens/ })).toBeDefined();
  expect(await a.find({ type: 'Text', text: /5-hour window 15% used/ })).toBeDefined();
  expect(await a.find({ type: 'Text', text: 'child-a · Running' })).toBeDefined();
  expect(await a.find({ type: 'Text', text: /Session Cockpit policy checks · \d+s ago/ })).toBeDefined();
  expect(await a.find({ type: 'Text', text: 'Compact when idle · Unavailable' })).toBeDefined();
  await a.unmount();
  switchDuringRead = true;
  const switching = await $.ui.mount(PANE);
  expect(await switching.find({ type: 'Text', text: /active chat changed/ })).toBeDefined();
  expect(await switching.find({ type: 'Text', text: /model-a/ })).toBeUndefined();
  expect(await switching.find({ type: 'Text', text: /Session Cockpit policy checks/ })).toBeUndefined();
  await switching.unmount();
  switchDuringRead = false;
  const b = await $.ui.mount(PANE);
  expect(await b.find({ type: 'Text', text: 'Session ID disposable-b' })).toBeDefined();
  expect(await b.find({ type: 'Text', text: /child-a/ })).toBeUndefined();
  await b.unmount();
});

test('a child turn refreshes the pane and a permission request affects only its own child', async ($, on) => {
  let invalidations = 0;
  let childStatus: 'running' | 'killed' = 'running';
  const sessionId = 'disposable-a';
  const request = {
    session_id: sessionId, cwd: '/work', transcript_path: '/work/fixture.jsonl',
    tool_name: 'Bash', tool_input: {},
  };
  on('session.id', () => ({ value: sessionId }));
  on('turn.start', (_, event) => ({ turnId: event.turnId }));
  on('classic.PermissionRequest', () => ({}));
  on('classic.PermissionDenied', () => ({}));
  on('ui.invalidate', () => {
    invalidations += 1;
    return { value: undefined };
  });
  on('agent.list', () => ({ value: [
    { id: 'check-a', type: 'child-a', status: childStatus, startTime: 0 },
    { id: 'check-b', type: 'child-b', status: 'running', startTime: 0 },
  ] }));
  await $.turn.start({ agentId: 'check-a', turnId: 'child-turn', text: '' });
  expect(invalidations).toBe(1);
  const permission = { ...request, hook_event_name: 'PermissionRequest' as const, agent_id: 'check-a' };
  await $.classic.PermissionRequest({ ...permission, session_id: 'different-chat' });
  const foreign = await $.ui.mount(PANE);
  expect(await foreign.find({ type: 'Text', text: 'child-a · Running' })).toBeDefined();
  await foreign.unmount();
  await $.classic.PermissionRequest(permission);
  const waiting = await $.ui.mount(PANE);
  expect(await waiting.find({ type: 'Text', text: 'child-a · Waiting for permission' })).toBeDefined();
  expect(await waiting.find({ type: 'Text', text: 'child-b · Running' })).toBeDefined();
  await waiting.unmount();
  await $.classic.PermissionDenied({
    ...request, hook_event_name: 'PermissionDenied', agent_id: 'check-a', tool_use_id: 'probe', reason: 'denied',
  });
  const cleared = await $.ui.mount(PANE);
  expect(await cleared.find({ type: 'Text', text: 'child-a · Running' })).toBeDefined();
  await cleared.unmount();
  childStatus = 'killed';
  const stopped = await $.ui.mount(PANE);
  expect(await stopped.find({ type: 'Text', text: 'child-a · Stopped' })).toBeDefined();
  await stopped.unmount();
});
