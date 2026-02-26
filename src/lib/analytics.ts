import posthog from "posthog-js";
import { useEffect } from "react";

// Check if analytics is enabled
export const isAnalyticsEnabled = (): boolean => {
  return localStorage.getItem('analytics-consent') === 'true';
};

// Safe PostHog functions that check consent before firing
export const analytics = {
  // Track page views
  pageview: (path?: string) => {
    if (isAnalyticsEnabled()) {
      posthog.capture('$pageview', { path });
    }
  },

  // Track custom events
  track: (event: string, properties?: Record<string, any>) => {
    if (isAnalyticsEnabled()) {
      posthog.capture(event, properties);
    }
  },

  // Track button clicks
  click: (buttonName: string, properties?: Record<string, any>) => {
    if (isAnalyticsEnabled()) {
      posthog.capture('Button Clicked', { button: buttonName, ...properties });
    }
  },

  // Track form submissions
  formSubmit: (formName: string, properties?: Record<string, any>) => {
    if (isAnalyticsEnabled()) {
      posthog.capture('Form Submitted', { form: formName, ...properties });
    }
  },

  // Track modal interactions
  modalView: (modalName: string, properties?: Record<string, any>) => {
    if (isAnalyticsEnabled()) {
      posthog.capture('Modal Viewed', { modal: modalName, ...properties });
    }
  },

  // Track project/case study interactions
  projectView: (projectName: string, properties?: Record<string, any>) => {
    if (isAnalyticsEnabled()) {
      posthog.capture('Project Viewed', { project: projectName, ...properties });
    }
  },

  // Track slider interactions
  sliderInteraction: (action: string, properties?: Record<string, any>) => {
    if (isAnalyticsEnabled()) {
      posthog.capture('Slider Interaction', { action, ...properties });
    }
  },

  // Identify users (if needed)
  identify: (userId: string, properties?: Record<string, any>) => {
    if (isAnalyticsEnabled()) {
      posthog.identify(userId, properties);
    }
  },

  // Reset user data
  reset: () => {
    if (isAnalyticsEnabled()) {
      posthog.reset();
    }
  },
};

// Hook for tracking page views in components
export const usePageTracking = () => {
  useEffect(() => {
    analytics.pageview(window.location.pathname);
  }, []);
};
