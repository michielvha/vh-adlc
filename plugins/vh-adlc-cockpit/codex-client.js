import { observeSession } from "./observe.js";
import { renderLoading, renderObserve } from "./panel.js";

const root = document.querySelector("#cockpit");
const token = new URLSearchParams(location.hash.slice(1)).get("read");
let selection = null;
// Before the first snapshot there is no lease to end the polling, so a pane
// that cannot connect retries at these intervals and then stops with a notice.
const firstContactDelays = [1_000, 2_000, 4_000, 8_000, 16_000];
let attempts = 0;
const stopped = {
  binding: {
    status: "unbound",
    reason: "Session Cockpit stopped trying to connect. Reopen it from the chat with its deep link.",
  },
};

function hookReading(reading) {
  if (!reading) return undefined;
  return { value: reading.value, observedAt: Date.parse(reading.observedAt), source: "Codex hooks" };
}

async function render() {
  if (!token) {
    renderObserve(root, observeSession(null, null));
    return;
  }
  try {
    const response = await fetch("/snapshot", {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(3_000),
    });
    if ([401, 403, 410].includes(response.status)) {
      renderObserve(root, observeSession(selection, null));
      return;
    }
    if (!response.ok) throw new Error("The read-only connection is unavailable.");
    const { binding, capturedAt, activity, liveActivity, model, children = [] } = await response.json();
    const active = { ...binding, boundAt: Date.parse(binding.boundAt), expiresAt: Date.parse(binding.expiresAt) };
    selection ??= active;
    const view = observeSession(selection, {
      binding: active,
      capturedAt: Date.parse(capturedAt),
      children: children.map((child) => ({
        ...child,
        host: binding.host,
        instanceId: binding.instanceId,
        rootSessionId: binding.sessionId,
        name: `${child.agentType ?? "Codex child"} · ${child.id.slice(-8)}`,
        startedAt: Date.parse(child.startedAt),
        observedAt: Date.parse(child.observedAt),
        endedAt: Date.parse(child.endedAt),
      })),
      telemetry: {
        model: hookReading(model),
        activity: hookReading(liveActivity) ?? {
          value: activity,
          source: "Codex App Server · at launch",
          observedAt: active.boundAt,
          reason: "This connection can verify the thread ID. Live activity is unavailable.",
        },
      },
    });
    renderObserve(root, view, { pinned: true });
  } catch {
    renderObserve(root, observeSession(selection, null));
  }
  if (selection) {
    if (Date.now() < selection.expiresAt) setTimeout(render, 1_000);
  } else if (attempts < firstContactDelays.length) {
    setTimeout(render, firstContactDelays[attempts++]);
  } else {
    renderObserve(root, stopped);
  }
}

if (token) renderLoading(root);
void render();
