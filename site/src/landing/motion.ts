import { useSyncExternalStore } from 'react';

// The background motion switch, shared by every field on the page.
let paused = false;
const listeners = new Set<() => void>();

export const motion = {
  isPaused: () => paused,
  setPaused(next: boolean) {
    paused = next;
    listeners.forEach(listener => { listener(); });
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};

export function useMotionPaused() {
  return useSyncExternalStore(motion.subscribe, motion.isPaused, () => false);
}
