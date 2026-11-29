'use client';

import { useSyncExternalStore } from 'react';

/** One shared 1 s interval for every timer on screen. */
const listeners = new Set<() => void>();
let intervalId: number | null = null;
let current = 0;

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (intervalId === null) {
    current = Date.now();
    intervalId = window.setInterval(() => {
      current = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
    queueMicrotask(cb);
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  };
}

/** Returns epoch ms, ticking every second. 0 during SSR / before the first tick. */
export function useNow(): number {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => 0
  );
}
