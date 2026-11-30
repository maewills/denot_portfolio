import type { MetadataRoute } from "next";

/**
 * Crawlers for AI assistants and AI search, named so that letting them in is
 * a decision and not an accident of the `*` rule. Being read by these is how
 * the site turns up in answers from ChatGPT, Claude, Perplexity, Gemini and
 * Copilot. It also lets them train on the site's text; to allow search but
 * not training, move GPTBot, ClaudeBot, Google-Extended, Applebot-Extended
 * and CCBot to a rule of their own with `disallow: "/"` (docs/seo.md).
 */
export const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
] as const;

// First-party analytics proxy (PostHog) and the Notion webhooks: nothing to index.
const PRIVATE = ["/ingest/", "/api/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: [...AI_CRAWLERS], allow: "/", disallow: PRIVATE },
    ],
    sitemap: "https://denot.app/sitemap.xml",
  };
}
