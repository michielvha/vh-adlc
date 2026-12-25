// The shipped panel, untouched: panel.js and panel.css from the plugin.
import { renderObserve } from "/plugins/vh-adlc-cockpit/panel.js";

export const css = ["/plugins/vh-adlc-cockpit/panel.css"];

export function render(root, view, { pinned = false } = {}) {
  // codex-client.js draws nothing until its first snapshot arrives.
  if (!view) root.replaceChildren();
  else renderObserve(root, view, { pinned });
}
