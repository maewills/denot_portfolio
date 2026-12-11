import type { NextConfig } from "next";
import { POSTHOG_ASSETS_ORIGIN, POSTHOG_INGEST_ORIGIN } from "./src/lib/analytics/config";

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
  async rewrites() {
    // First-party proxy for PostHog (EU) so ad blockers don't drop events.
    // posthog-js is initialised with api_host "/ingest" (src/lib/analytics).
    // The end-to-end tests build with POSTHOG_INGEST_STAND_IN, a stand-in
    // PostHog (e2e/support/fake-posthog.mts), so no test event reaches the
    // real project; unset everywhere else. Scripts and remote config carry
    // no visitor data and always come from PostHog.
    const ingest = process.env.POSTHOG_INGEST_STAND_IN?.trim().replace(/\/+$/, "") || POSTHOG_INGEST_ORIGIN;
    return [
      { source: "/ingest/static/:path*", destination: `${POSTHOG_ASSETS_ORIGIN}/static/:path*` },
      { source: "/ingest/array/:path*", destination: `${POSTHOG_ASSETS_ORIGIN}/array/:path*` },
      { source: "/ingest/:path*", destination: `${ingest}/:path*` },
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
      ...MOVED_FILES.map(([from, to]) => ({ source: encodeURI(`/${from}`), destination: `/${to}`, permanent: true })),
    ];
  },
};

export default nextConfig;
