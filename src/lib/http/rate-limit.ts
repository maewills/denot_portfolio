/**
 * A per-instance limiter for the routes that make the server work on a
 * stranger's request (/media fetches a file; the webhook routes clear the
 * cache): so many requests a minute from one caller to one route.
 * Cut down from REPO THEM (github.com/maewills/repo-them-cms, lib/rate-limit.ts),
 * memory only: enough to stop one client sitting in a loop, not a
 * distributed flood, which Vercel's own firewall is for.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** The most callers remembered at once. */
export const MAX_BUCKETS = 10_000;

function sweep(now: number) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  const keep = Math.floor(MAX_BUCKETS * 0.9);
  for (const k of buckets.keys()) {
    if (buckets.size <= keep) break;
    buckets.delete(k);
  }
}

/** For tests: this instance's memory as a cold start finds it. */
export const forgetCallers = (): void => buckets.clear();

/** The caller's address, as the platform's proxy says. Best effort: an
 *  identifier to bound casual abuse, not an authentication signal. */
function clientId(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") || "unknown";
}

/**
 * One more request from this caller to `key`: null when it may go ahead, or
 * the 429 to answer with.
 */
export function rateLimit(
  request: { headers: Headers },
  { key, max, windowMs }: { key: string; max: number; windowMs: number },
  now: number = Date.now(),
): Response | null {
  sweep(now);
  const id = `${key}:${clientId(request.headers)}`;
  let bucket = buckets.get(id);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(id, bucket);
  }
  bucket.count += 1;
  if (bucket.count <= max) return null;
  const retry = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  return new Response("Too many requests", { status: 429, headers: { "Retry-After": String(retry), "Cache-Control": "no-store" } });
}
