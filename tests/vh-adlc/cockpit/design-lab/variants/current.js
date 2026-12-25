// The shipped panel, untouched: panel.js and panel.css from the plugin.
import { renderLoading, renderObserve } from "/plugins/vh-adlc-cockpit/panel.js";

export const css = ["/plugins/vh-adlc-cockpit/panel.css"];

export function render(root, view, { pinned = false, now } = {}) {
  if (!view) renderLoading(root);
  else renderObserve(root, view, { pinned, now });
}
