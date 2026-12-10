import type { NextConfig } from "next";
import { POSTHOG_ASSETS_ORIGIN, POSTHOG_INGEST_ORIGIN } from "./src/lib/analytics/config";

/**
 * Pictures that sat loose at the root of public/ until they were filed in
 * folders, old name to new. The old addresses may be held outside the code
 * (search engines took the drawings from the Art page's structured data), so
 * each still lands, for good. Sources are written as a browser asks for them,
 * spaces as %20 (next.config.test.ts).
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
  ["denot background transparent bottonm.png", "scenes/hero-landscape.png"],
  ["denot background var flipped.png", "scenes/autumn-river-flipped.png"],
  ["moon.png", "scenes/moon.png"],
  ["cat5.webp", "slider/cat.webp"],
  ["slide-sign.png", "slider/sign.png"],
  ["pile of leaves 3.png", "seasons/autumn/pile-main.png"],
  ["pile of leaves 2.png", "seasons/autumn/pile-alt.png"],
  ["leaf 1.png", "seasons/autumn/leaf-1.png"],
  ["leaf 2.png", "seasons/autumn/leaf-2.png"],
  ["leaf 3.png", "seasons/autumn/leaf-3.png"],
  ["leaf 4.png", "seasons/autumn/leaf-4.png"],
  ["leaf 5.png", "seasons/autumn/leaf-5.png"],
  ["leaf 6.png", "seasons/autumn/leaf-6.png"],
  ["leaf 7.png", "seasons/autumn/leaf-7.png"],
  ["leaf 8.png", "seasons/autumn/leaf-8.png"],
  ["leaf 9.png", "seasons/autumn/leaf-9.png"],
  ["leaf 10.png", "seasons/autumn/leaf-10.png"],
  ["leaf 11.png", "seasons/autumn/leaf-11.png"],
  ["leaf 12.png", "seasons/autumn/leaf-12.png"],
  ["leaf 13.png", "seasons/autumn/leaf-13.png"],
  ["leaf 14.png", "seasons/autumn/leaf-14.png"],
];

const nextConfig: NextConfig = {
  /* config options here */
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
      // read as a helpdesk (src/lib/site/sponsor.ts). Old links still land.
      { source: "/support", destination: "/sponsor", permanent: false },
      ...MOVED_FILES.map(([from, to]) => ({ source: encodeURI(`/${from}`), destination: `/${to}`, permanent: true })),
    ];
  },
};

export default nextConfig;
