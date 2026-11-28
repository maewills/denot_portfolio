"use client";

import { useEffect } from "react";
import { handleLinkClick, startAnalytics } from "@/lib/analytics";

/**
 * Starts PostHog + GA4 on load for visitors who already accepted analytics,
 * and tracks clicks on the site's conversion links (mailto / portfolio).
 * Renders nothing.
 */
export function AnalyticsProvider() {
  useEffect(() => {
    startAnalytics();
    document.addEventListener("click", handleLinkClick, true);
    return () => document.removeEventListener("click", handleLinkClick, true);
  }, []);

  return null;
}
