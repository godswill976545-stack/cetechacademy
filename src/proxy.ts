import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const isPublicRoute = createRouteMatcher([
  '/',
  '/about',
  '/login',
  '/signup',
  '/verify',
  '/privacy',
  '/terms',
  '/cookies',
  '/api/paystack-webhook',
  '/api/contact',
  '/api/clerk-webhook',
]);

// ---------------------------------------------------------------------------
// Rate limiting (best-effort, in-memory).
// NOTE: This cache is per serverless instance and resets on cold start, so it
// is a soft speed bump, not a hard guarantee. For production-grade limits use a
// shared store (e.g. Upstash Redis / @upstash/ratelimit). Auth endpoints are
// additionally rate-limited by Clerk itself.
// ---------------------------------------------------------------------------
const ipCache = new Map<string, { count: number; lastReset: number }>();
const DEFAULT_LIMIT = 100;
// Stricter caps for sensitive, unauthenticated endpoints.
const ROUTE_LIMITS: { prefix: string; limit: number }[] = [
  { prefix: '/api/contact', limit: 5 },
];
const WINDOW = 60 * 1000;
const EVICTION_INTERVAL = 5 * 60 * 1000;
const MAX_CACHE_SIZE = 10000;
let lastEviction = Date.now();

function getClientIp(request: NextRequest): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? 'unknown';
}

function limitForPath(pathname: string): number {
  const match = ROUTE_LIMITS.find((r) => pathname.startsWith(r.prefix));
  return match ? match.limit : DEFAULT_LIMIT;
}

function evictStaleEntries() {
  const now = Date.now();
  if (now - lastEviction < EVICTION_INTERVAL) return;
  lastEviction = now;
  for (const [ip, data] of ipCache.entries()) {
    if (now - data.lastReset > WINDOW * 2) {
      ipCache.delete(ip);
    }
  }
  if (ipCache.size > MAX_CACHE_SIZE) {
    const entries = Array.from(ipCache.entries());
    entries.sort((a, b) => a[1].lastReset - b[1].lastReset);
    const toDelete = entries.slice(0, entries.length - MAX_CACHE_SIZE);
    toDelete.forEach(([ip]) => ipCache.delete(ip));
  }
}

function rateLimit(request: NextRequest) {
  evictStaleEntries();
  const pathname = request.nextUrl.pathname;
  const limit = limitForPath(pathname);
  // Bucket per (ip + route-group) so a strict route can't be starved by others.
  const key = `${getClientIp(request)}:${limit === DEFAULT_LIMIT ? 'default' : pathname}`;
  const now = Date.now();
  const userData = ipCache.get(key) || { count: 0, lastReset: now };

  if (now - userData.lastReset > WINDOW) {
    userData.count = 1;
    userData.lastReset = now;
  } else {
    userData.count++;
  }

  ipCache.set(key, userData);

  if (userData.count > limit) {
    return new NextResponse(
      JSON.stringify({ error: 'Too many requests. Please try again later.' }),
      { status: 429, headers: { 'content-type': 'application/json' } }
    );
  }
  return null;
}

export default clerkMiddleware(async (auth, req) => {
  // Apply rate limiting to API routes
  if (req.nextUrl.pathname.startsWith('/api')) {
    const rateLimitResponse = rateLimit(req);
    if (rateLimitResponse) return rateLimitResponse;
  }

  // Protect non-public routes
  if (!isPublicRoute(req)) {
    await auth.protect();
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
    '/__clerk/(.*)',
  ],
};
