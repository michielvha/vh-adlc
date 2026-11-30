import { dlopen } from "bun:ffi";

export type ClockSample = { wallMs: number; continuousMs: number };
export type HubClock = () => ClockSample;

export function macContinuousClock(): HubClock {
  if (process.platform !== "darwin") throw new Error("The hub requires the macOS continuous clock");
  const { symbols } = dlopen("/usr/lib/libSystem.B.dylib", {
    mach_continuous_time: { args: [], returns: "u64" },
    mach_timebase_info: { args: ["ptr"], returns: "i32" },
  });
  const ratio = new Uint32Array(2);
  if (symbols.mach_timebase_info(ratio) !== 0 || !ratio[0] || !ratio[1]) {
    throw new Error("The macOS continuous clock is unavailable");
  }
  const numerator = BigInt(ratio[0]);
  const denominator = BigInt(ratio[1]) * 1_000_000n;
  const sample = () => ({
    wallMs: Date.now(),
    continuousMs: Number(symbols.mach_continuous_time() * numerator / denominator),
  });
  sample();
  return sample;
}

export function advanceEffectiveClock(previous: ClockSample, current: ClockSample): ClockSample {
  if (current.continuousMs < previous.continuousMs) throw new Error("The continuous clock moved backward");
  return {
    wallMs: Math.max(current.wallMs, previous.wallMs + current.continuousMs - previous.continuousMs),
    continuousMs: current.continuousMs,
  };
}
