import { useEffect, type EffectCallback } from 'react';

/** Runs once after mount: subscriptions to browser APIs and DOM setup. */
export function useMountEffect(effect: EffectCallback) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(effect, []);
}
