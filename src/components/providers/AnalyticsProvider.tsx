"use client";

import { useEffect } from "react";
import { syncConsentFromStorage, trackLinkClick, startAnalytics } from "@/lib/analytics";
import { watchReloads } from "@/lib/analytics/reloads";

/**
 * Starts PostHog + GA4 on load for visitors who already accepted analytics,
 * tracks clicks on the site's conversion links (mailto / portfolio),
 * applies consent changes made in other open tabs, and says how a page that
 * was reloaded came to be (page_reloaded, src/lib/analytics/reloads.ts).
 * Renders nothing.
 */
export function AnalyticsProvider() {
  useEffect(() => {
    startAnalytics();
    // After analytics have started: a page that came by a reload says so at once.
    const stopWatching = watchReloads();
    document.addEventListener("click", trackLinkClick, true);
    window.addEventListener("storage", syncConsentFromStorage);
    return () => {
      stopWatching();
      document.removeEventListener("click", trackLinkClick, true);
      window.removeEventListener("storage", syncConsentFromStorage);
    };
  }, []);

  return null;
}
