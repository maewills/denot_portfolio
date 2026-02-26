"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

export function PostHogProvider() {
  useEffect(() => {
    // Check if user has consented to analytics
    const analyticsConsent = localStorage.getItem('analytics-consent');
    
    if (analyticsConsent === 'true') {
      // Initialize PostHog only if user has consented
      posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY || '', {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com',
        person_profiles: 'identified_only', // Only create profiles for identified users
        loaded: (posthog) => {
          console.log('PostHog initialized with user consent - EU Region');
        },
      });
    } else if (analyticsConsent === 'false') {
      // User has declined analytics - ensure PostHog is not initialized
      console.log('Analytics declined by user - PostHog not initialized');
    }
  }, []);

  return null;
}
