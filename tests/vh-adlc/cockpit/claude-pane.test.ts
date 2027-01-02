import { expect, mock, test } from "bun:test";
import { register } from "./claude-pane/hooks/register.js";

const pane = { requestId: "cockpit-pane-probe" };

test("the probe draws the session ID supplied by the current Claude host on every render", async () => {
  const open = mock(async (_options: object) => {});
  const registerCommand = mock(async (_command: object) => {});
  const host = (id: string) => ({
    command: { register: registerCommand },
    session: { id: async () => id },
    ui: { open, resolve: () => ({ Text: (props: object) => props }) },
  });
  const next = mock((event: object) => event);
  type Hook = ($: ReturnType<typeof host>, event: object, next: (event: object) => object) => Promise<object>;
  const hooks = new Map<string, Hook>();
  register((name: string, matcherOrHook: object | Hook, hook?: Hook) => {
    const handler = typeof matcherOrHook === "function" ? matcherOrHook : hook;
    if (!handler) throw new Error(`Missing handler for ${name}`);
    hooks.set(name, handler);
  });
  const start = hooks.get("session.start");
  const run = hooks.get("command.run");
  const render = hooks.get("ui.render");
  if (!start || !run || !render) throw new Error("Missing pane hooks");

  const first = host("fixture-chat-a");
  const second = host("fixture-chat-b");

  await start(first, {}, next);
  expect(registerCommand).toHaveBeenCalledWith({
    name: "cockpit-pane-probe",
    description: "Open the read-only Session Cockpit qualification pane",
  });
  expect(await run(first, {}, next)).toEqual({});
  expect(open).toHaveBeenCalledWith({
    id: pane.requestId,
    title: "Session Cockpit probe",
    closeOnEscape: true,
  });

  for (const [client, id] of [[first, "fixture-chat-a"], [second, "fixture-chat-b"], [first, "fixture-chat-a"]] as const) {
    expect(await render(client, pane, next)).toEqual({ children: [`Session ID ${id}`] });
  }
  const foreignPane = { requestId: "other-pane" };
  expect(await render(first, foreignPane, next)).toBe(foreignPane);
  expect(await render(host(""), pane, next)).toEqual({ children: ["Session ID unavailable"] });
});
