import type { NextConfig } from "next";
import { POSTHOG_ASSETS_ORIGIN, POSTHOG_INGEST_ORIGIN } from "./src/lib/analytics/config";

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
      // read as a helpdesk (src/lib/site/support.ts). Old links still land.
      { source: "/support", destination: "/sponsor", permanent: false },
    ];
  },
};

export default nextConfig;
