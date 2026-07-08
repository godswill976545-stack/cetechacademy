'use client';

import { useEffect, useState } from 'react';

/**
 * Gates decorative WebGL/GPU effects (Aurora shader, Antigravity particles).
 *
 * Returns `false` until the browser goes idle, and stays `false` entirely on
 * devices/contexts where these effects would hurt more than they help:
 *   - `prefers-reduced-motion: reduce`
 *   - touch-primary / small screens (`pointer: coarse`, `max-width: 1024px`)
 *   - Data Saver enabled (`navigator.connection.saveData`)
 *   - low-memory devices (`navigator.deviceMemory < 4`)
 *
 * On capable devices it flips to `true` from `requestIdleCallback`, so three.js
 * / ogl load and start their render loops AFTER FCP/LCP/TTI — keeping them out
 * of the Total Blocking Time window instead of blocking first paint.
 */
export function useHeavyVisualsEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
    const smallScreen = window.matchMedia('(max-width: 1024px)').matches;

    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean };
      deviceMemory?: number;
    };
    const saveData = nav.connection?.saveData === true;
    const lowMemory =
      typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 && nav.deviceMemory < 4;

    if (reduceMotion || coarsePointer || smallScreen || saveData || lowMemory) return;

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    const enable = () => setEnabled(true);
    let idleHandle: number;
    let timeoutHandle: ReturnType<typeof setTimeout>;

    if (typeof win.requestIdleCallback === 'function') {
      idleHandle = win.requestIdleCallback(enable, { timeout: 3000 });
    } else {
      timeoutHandle = setTimeout(enable, 1500);
    }

    return () => {
      if (typeof win.cancelIdleCallback === 'function' && idleHandle !== undefined) {
        win.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
    };
  }, []);

  return enabled;
}
