// What every SDD operation reads before acting, and the lenses a spec review applies
// (references/loop-settings.md). The procedure and lenses are the consumer's; this only lists them.
import { exportIgnored, loadLoopSettingsAt, type Lens, type LoopSettings } from "./settings";
import { classify, fetchTip, settingsEntry, unverified, type Freshness } from "./freshness";
import { pluginStatus, type PluginStatus } from "./plugin-version";

export type LoopContext = { read: string[]; lenses: Lens[]; lensText: string; feature_guide: LoopSettings["feature_guide"] };

export function loopContext(settings: LoopSettings): LoopContext {
  const read = [...settings.instruction_files, ...(settings.project_procedure ? [settings.project_procedure] : [])];
  const lensText = settings.lenses.map(lens => `- ${lens.name} (${lens.severity}): ${lens.check}`).join("\n");
  return { read, lenses: settings.lenses, lensText, feature_guide: settings.feature_guide };
}

/** The `context` command's report: the reading list, lenses, plugin status and instruction freshness. */
export function contextReport(settings: LoopSettings, defaultBranch?: string): LoopContext & { plugin: PluginStatus; freshness: Freshness } {
  const tip = fetchTip(settings.root, defaultBranch);
  // The settings entry is compared at the path the loader was asked for, so deleting a symlinked settings
  // file reads as removed even when its target stays (docs/specs/context-freshness-hardening.md).
  const settingsState: Freshness["settings"] = settingsEntry(settings.root, tip, settings.settings_entry);
  let listed = loopContext(settings);
  // Settings the tip changed or deleted: take the list and lenses from the tip when its settings load,
  // otherwise keep the local ones and name them as the settings actually read.
  if ((settingsState.state === "stale" || settingsState.state === "removed") && "tip" in tip) {
    try { listed = loopContext(loadLoopSettingsAt(settings.root, tip.tip)); }
    catch (error) {
      settingsState.error = error instanceof Error ? error.message : String(error);
      settingsState.read = settings.configured ? settings.settings_entry : null;
    }
  }
  // Unchanged settings that the tip marks export-ignore would still be refused by a review of the tip.
  else if ("tip" in tip && settings.configured) {
    const ignored = exportIgnored(settings.root, tip.tip, settings.settings_entry);
    if (ignored) { settingsState.error = ignored; settingsState.read = settings.settings_entry; }
  }
  const freshness: Freshness = "tip" in tip
    ? { default_branch: tip.branch, tip: tip.tip, settings: settingsState, files: listed.read.map(path => classify(settings.root, tip, path)) }
    : { default_branch: tip.branch, tip: null, reason: tip.reason, settings: settingsState, files: listed.read.map(unverified) };
  return { ...listed, plugin: pluginStatus(settings.root), freshness };
}
