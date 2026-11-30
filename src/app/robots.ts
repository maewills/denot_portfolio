import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // First-party analytics proxy (PostHog) and the Notion webhooks —
      // nothing to index.
      disallow: ["/ingest/", "/api/"],
    },
    sitemap: "https://denot.app/sitemap.xml",
  };
}
