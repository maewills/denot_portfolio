/**
 * Analytics configuration — the single source of truth for both providers.
 *
 * These IDs are public, client-side identifiers (they ship in every page's
 * JavaScript by design), so they live in code rather than in Vercel env vars.
 * That keeps tracking working on every build without dashboard setup — the
 * previous env-var approach silently shipped an empty PostHog key.
 *
 * PostHog project: hello@denot.app account, EU Cloud (eu.posthog.com).
 * GA4 property:    measurement ID below (Google Analytics → Admin → Data streams).
 */

export const POSTHOG_KEY = "phc_yGAnNz9ZiPCnUm8rt7mT6iiRKfxtB9gxXTbFiseot7ug";

/**
 * Events go through our own domain (`/ingest`, rewritten to PostHog EU in
 * next.config.ts) so ad blockers that block *.posthog.com don't drop them.
 */
export const POSTHOG_API_HOST = "/ingest";
export const POSTHOG_UI_HOST = "https://eu.posthog.com";
export const POSTHOG_INGEST_ORIGIN = "https://eu.i.posthog.com";
export const POSTHOG_ASSETS_ORIGIN = "https://eu-assets.i.posthog.com";

export const GA4_MEASUREMENT_ID = "G-YJCZX26GJ8";

/**
 * Only these hostnames send data, so local dev and Vercel preview deployments
 * never pollute production numbers. Add a hostname here if the site gets a
 * new production domain.
 */
export const TRACKED_HOSTNAMES: readonly string[] = ["denot.app", "www.denot.app"];

/**
 * Build with NEXT_PUBLIC_ANALYTICS_FORCE=true to track on any hostname
 * (used by the end-to-end tests against localhost).
 */
export function isTrackedHostname(hostname: string): boolean {
  if (process.env.NEXT_PUBLIC_ANALYTICS_FORCE === "true") return true;
  return TRACKED_HOSTNAMES.includes(hostname);
}
