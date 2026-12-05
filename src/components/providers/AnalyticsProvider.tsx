"use client";

import { useEffect } from "react";
import { handleConsentStorageChange, handleLinkClick, startAnalytics } from "@/lib/analytics";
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
    document.addEventListener("click", handleLinkClick, true);
    window.addEventListener("storage", handleConsentStorageChange);
    return () => {
      stopWatching();
      document.removeEventListener("click", handleLinkClick, true);
      window.removeEventListener("storage", handleConsentStorageChange);
    };
  }, []);

  return null;
}
