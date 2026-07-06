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

    posthog.init(token, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      capture_pageview: false,
      capture_pageleave: true,
    });
  }, []);

  return <>{children}</>;
}
