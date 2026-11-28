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
    return [
      { source: "/ingest/static/:path*", destination: `${POSTHOG_ASSETS_ORIGIN}/static/:path*` },
      { source: "/ingest/array/:path*", destination: `${POSTHOG_ASSETS_ORIGIN}/array/:path*` },
      { source: "/ingest/:path*", destination: `${POSTHOG_INGEST_ORIGIN}/:path*` },
    ];
  },
  async redirects() {
    return [
      // Clean branded URL for the portfolio; swap the destination if the
      // portfolio moves (temporary redirect so browsers don't cache it).
      {
        source: "/portfolio",
        destination:
          "https://glossy-time-21a.notion.site/Megan-Williams-Product-Experience-Web-Designer-eb86f6ccb2c1839da28601613be432e5",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
