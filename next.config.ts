import type { NextConfig } from "next";
import { POSTHOG_ASSETS_ORIGIN, POSTHOG_INGEST_ORIGIN, POSTHOG_KEY } from "./src/lib/analytics/config";

/**
 * Pictures that sat loose at the root of public/ until they were filed in
 * folders, old name to new, and the paintings since encoded to WebP from
 * their originals in art/ (scripts/pictures.ts), PNG to WebP. The old
 * addresses may be held outside the code (search engines took the drawings
 * from the Art page's structured data, and a page open across a deploy asks
 * for what it was built with), so each still lands, for good. Sources are
 * written as a browser asks for them, spaces as %20 (next.config.test.ts).
 */
const MOVED_FILES: readonly (readonly [string, string])[] = [
  ["alien1.png", "drawings/alien.png"],
  ["cat 1.png", "drawings/cat.png"],
  ["doggo 3.png", "drawings/dog.png"],
  ["ghost 1.png", "drawings/ghost.png"],
  ["mummy.png", "drawings/mummy.png"],
  ["pumpkin 1.png", "drawings/pumpkin-1.png"],
  ["pumpkin 2.png", "drawings/pumpkin-2.png"],
  ["skellington1.png", "drawings/skeleton.png"],
  ["witch 3.png", "drawings/witch.png"],
  ["denot background var.png", "drawings/autumn-river.png"],
  ["denot background transparent bottonm.png", "scenes/hero-landscape.webp"],
  ["denot background var flipped.png", "scenes/autumn-river-flipped.webp"],
  ["moon.png", "scenes/moon.webp"],
  ["cat5.webp", "slider/cat.webp"],
  ["slide-sign.png", "slider/sign.webp"],
  ["pile of leaves 3.png", "seasons/autumn/pile-main.webp"],
  ["pile of leaves 2.png", "seasons/autumn/pile-alt.webp"],
  ["leaf 1.png", "seasons/autumn/leaf-1.webp"],
  ["leaf 2.png", "seasons/autumn/leaf-2.webp"],
  ["leaf 3.png", "seasons/autumn/leaf-3.webp"],
  ["leaf 4.png", "seasons/autumn/leaf-4.webp"],
  ["leaf 5.png", "seasons/autumn/leaf-5.webp"],
  ["leaf 6.png", "seasons/autumn/leaf-6.webp"],
  ["leaf 7.png", "seasons/autumn/leaf-7.webp"],
  ["leaf 8.png", "seasons/autumn/leaf-8.webp"],
  ["leaf 9.png", "seasons/autumn/leaf-9.webp"],
  ["leaf 10.png", "seasons/autumn/leaf-10.webp"],
  ["leaf 11.png", "seasons/autumn/leaf-11.webp"],
  ["leaf 12.png", "seasons/autumn/leaf-12.webp"],
  ["leaf 13.png", "seasons/autumn/leaf-13.webp"],
  ["leaf 14.png", "seasons/autumn/leaf-14.webp"],
  ["scenes/hero-landscape.png", "scenes/hero-landscape.webp"],
  ["scenes/autumn-river-flipped.png", "scenes/autumn-river-flipped.webp"],
  ["scenes/moon.png", "scenes/moon.webp"],
  ["slider/sign.png", "slider/sign.webp"],
  ["seasons/autumn/pile-main.png", "seasons/autumn/pile-main.webp"],
  ["seasons/autumn/pile-alt.png", "seasons/autumn/pile-alt.webp"],
  ...Array.from({ length: 14 }, (_, i) => [`seasons/autumn/leaf-${i + 1}.png`, `seasons/autumn/leaf-${i + 1}.webp`] as const),
];

/** Any page's address with a slash on the end, but the analytics proxy's and the API's. */
const TRAILING_SLASH = "/:path((?!ingest/|api/).+)/";

/**
 * What /ingest passes on to PostHog, and nothing else (docs/performance.md,
 * "The analytics proxy"). Everything here is answered from this site's own
 * address, so a path that reached PostHog's private API, or another
 * project's scripts, would be served as the site's:
 *
 * - `INGESTED`: where posthog-js sends what it records and asks for flags,
 *   surveys, tours, experiments and chat. The paths under `e`, `s` and `i`
 *   are chosen by PostHog's remote config (it says `/i/v0/e/` for events),
 *   so those three are taken whole.
 * - the static files posthog-js loads (its recorder, its surveys), by name;
 * - this project's own remote config, and no other project's.
 *
 * A path's letters are held to what PostHog's are: no dot outside a static
 * file's name, and no `..`, which the host would resolve, after the match,
 * into a path these rules refuse. next.config.test.ts reads the installed
 * posthog-js for every path it asks for, so an upgrade that asks for a new
 * one fails there until it is let through.
 */
const INGESTED = "e|s|i|flags|api/(?:surveys|product_tours|web_experiments|early_access_features|conversations)";
const STATIC_FILE = "[\\w-][\\w.-]*(?:/[\\w-][\\w.-]*)*";
const REMOTE_CONFIG = "config|config\\.js";

/**
 * Headers every page and file the site sends carries, but /media's, which
 * sends a stricter set of its own (src/app/media/[...parts]/route.ts): two
 * policies sent together are both enforced only where the host keeps both
 * (docs/performance.md, "Headers"). The policy names no script source: one
 * strict enough to matter needs a nonce per request, and that would render
 * every page on every visit. What it does hold: no other site may frame a
 * page, no `<base>` can move the page's own links, no plugin runs, and no
 * form posts anywhere but here.
 */
export const SECURITY_HEADERS: readonly { key: string; value: string }[] = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  // frame-ancestors' older form, for browsers that predate it
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** Every address but /media's. */
const ALL_BUT_MEDIA = "/:path((?!media/).*)";

const nextConfig: NextConfig = {
  // No X-Powered-By header: it tells a visitor nothing and an attacker which
  // server to try (docs/performance.md, "Headers").
  poweredByHeader: false,
  turbopack: {
    root: __dirname,
  },
  // PostHog's API paths rely on trailing slashes (e.g. /ingest/e/); don't
  // let Next.js redirect them away.
  skipTrailingSlashRedirect: true,
  async headers() {
    return [{ source: ALL_BUT_MEDIA, headers: [...SECURITY_HEADERS] }];
  },
  async rewrites() {
    // First-party proxy for PostHog (EU) so ad blockers don't drop events.
    // posthog-js is initialised with api_host "/ingest" (src/lib/analytics).
    // The end-to-end tests build with POSTHOG_INGEST_STAND_IN, a stand-in
    // PostHog (e2e/support/fake-posthog.mts), so no test event reaches the
    // real project; unset everywhere else. Scripts and remote config carry
    // no visitor data and always come from PostHog. Only what INGESTED,
    // STATIC_FILE and REMOTE_CONFIG name is passed on; any other /ingest
    // address is the site's 404.
    const ingest = process.env.POSTHOG_INGEST_STAND_IN?.trim().replace(/\/+$/, "") || POSTHOG_INGEST_ORIGIN;
    return [
      { source: `/ingest/static/:path(${STATIC_FILE})`, destination: `${POSTHOG_ASSETS_ORIGIN}/static/:path` },
      { source: `/ingest/array/${POSTHOG_KEY}/:file(${REMOTE_CONFIG})`, destination: `${POSTHOG_ASSETS_ORIGIN}/array/${POSTHOG_KEY}/:file` },
      { source: `/ingest/:path((?:${INGESTED})(?:/[\\w/-]*)?)`, destination: `${ingest}/:path` },
    ];
  },
  async redirects() {
    return [
      // The portfolio lives on the site now (src/app/work). /portfolio is
      // kept because it has been shared; the redirect is temporary so
      // browsers don't cache it if the portfolio ever moves again.
      { source: "/portfolio", destination: "/work", permanent: false },
      // A short address for the link-in-bio page, matching the @maewills handle.
      { source: "/maewills", destination: "/links", permanent: false },
      // The sponsor page was /support until it was renamed, so it would not
      // read as a helpdesk (src/lib/site/sponsor.ts). Old links still land,
      // and the move is for good, so search engines carry the old address's
      // standing to the new one.
      { source: "/support", destination: "/sponsor", permanent: true },
      // One address for each page: /about/ leads to /about for good, so a
      // link with a slash on the end is not a second copy of the page. Next
      // would do this itself but for skipTrailingSlashRedirect (above), which
      // PostHog's /ingest/ paths need; those and the API's are left alone.
      { source: TRAILING_SLASH, destination: "/:path", permanent: true },
      // The home page answers at /index too (Next's name for the root page),
      // a second copy of it; it leads to / for good.
      { source: "/index", destination: "/", permanent: true },
      ...MOVED_FILES.map(([from, to]) => ({ source: encodeURI(`/${from}`), destination: `/${to}`, permanent: true })),
    ];
  },
};

export default nextConfig;
