/**
 * The limits of the plugin's capacity check that the operator set for this run. A live session has an
 * allowlisted environment, and without these a busy host's disk would refuse every agent the case is about.
 */
export function hostLimits(from: Record<string, string | undefined> = process.env): Record<string, string> {
  return Object.fromEntries(["VH_ADLC_MAX_USED_PCT", "VH_ADLC_MIN_FREE_GIB"].flatMap((key) => from[key] ? [[key, from[key]!]] : []));
}
