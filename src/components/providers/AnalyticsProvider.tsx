"use client";

import { useEffect } from "react";
import { handleConsentStorageChange, handleLinkClick, startAnalytics } from "@/lib/analytics";

/**
 * Starts PostHog + GA4 on load for visitors who already accepted analytics,
 * tracks clicks on the site's conversion links (mailto / portfolio), and
 * applies consent changes made in other open tabs. Renders nothing.
 */
export function AnalyticsProvider() {
  useEffect(() => {
    startAnalytics();
    document.addEventListener("click", handleLinkClick, true);
    window.addEventListener("storage", handleConsentStorageChange);
    return () => {
      document.removeEventListener("click", handleLinkClick, true);
      window.removeEventListener("storage", handleConsentStorageChange);
    };
  }, []);

  return null;
}
