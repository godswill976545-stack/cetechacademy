'use client';

import { useEffect } from 'react';
import posthog from 'posthog-js';

/**
 * Initializes PostHog AFTER hydration.
 *
 * PostHog injects scripts (surveys, session recording) into <body>. Doing this
 * eagerly via `instrumentation-client.ts` runs before React hydrates and shifts
 * the DOM, producing hydration mismatches. Running it in an effect guarantees it
 * only touches the DOM once the client tree is stable.
 */
export default function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
    if (!token || posthog.__loaded) return;

    // Defer initialization until the browser is idle. PostHog pulls in ~95 KiB
    // of recorder/surveys/autocapture scripts; loading them after the page is
    // interactive keeps them out of the FCP/LCP/TBT window.
    const init = () => {
      if (posthog.__loaded) return;
      posthog.init(token, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
        capture_pageview: false,
        capture_pageleave: true,
      });
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    let idleHandle: number;
    let timeoutHandle: ReturnType<typeof setTimeout>;
    if (typeof win.requestIdleCallback === 'function') {
      idleHandle = win.requestIdleCallback(init, { timeout: 4000 });
    } else {
      timeoutHandle = setTimeout(init, 2000);
    }

    return () => {
      if (typeof win.cancelIdleCallback === 'function' && idleHandle !== undefined) {
        win.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
    };
  }, []);

  return <>{children}</>;
}
