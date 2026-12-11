/**
 * Google Analytics 4 (gtag.js) with Consent Mode v2.
 *
 * gtag.js is only fetched after the visitor accepts analytics. Ad-related
 * consent stays denied permanently: this site runs no ads. Withdrawn,
 * nothing more reaches Google from the page view, the tag's reports on
 * itself included (google-guard.ts).
 */

import { closeToGoogle, installGoogleGuard } from "./google-guard";

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
    [gaDisableFlag: `ga-disable-${string}`]: boolean | undefined;
  }
}

export const GTAG_SCRIPT_ID = "ga4-gtag";

const ADS_DENIED = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
} as const;

export function loadGA(measurementId: string, options: { debug?: boolean } = {}): void {
  // In place before gtag.js runs, so all it sends passes the guard.
  installGoogleGuard();
  closeToGoogle(false);
  window[`ga-disable-${measurementId}`] = false;

  if (window.gtag) {
    // Already loaded earlier in this page view (consent withdrawn, then given again).
    window.gtag("consent", "update", { ...ADS_DENIED, analytics_storage: "granted" });
    return;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag.js only understands the real `arguments` object, not an array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };

  window.gtag("consent", "default", { ...ADS_DENIED, analytics_storage: "denied" });
  window.gtag("consent", "update", { ...ADS_DENIED, analytics_storage: "granted" });
  window.gtag("js", new Date());
  // SPA page views are sent by GA4 enhanced measurement ("page changes based
  // on browser history events"), which is enabled on this property.
  window.gtag("config", measurementId, options.debug ? { debug_mode: true } : {});

  if (!document.getElementById(GTAG_SCRIPT_ID)) {
    const script = document.createElement("script");
    script.id = GTAG_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }
}

export function disableGA(measurementId: string): void {
  // First, so not even the tag's answer to what follows reaches Google.
  closeToGoogle(true);
  window[`ga-disable-${measurementId}`] = true;
  window.gtag?.("consent", "update", { ...ADS_DENIED, analytics_storage: "denied" });
  deleteCookies((name) => name === "_ga" || name.startsWith("_ga_") || name === "_gid");
}

export function sendGAEvent(name: string, params: Record<string, string | number>): void {
  window.gtag?.("event", name, params);
}

/**
 * Expire cookies matching `predicate` on every domain scope they could have
 * been set on (host, .host, and each parent domain, e.g. .denot.app).
 */
export function deleteCookies(predicate: (name: string) => boolean): void {
  const names = document.cookie
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => name && predicate(name));
  if (names.length === 0) return;

  const labels = window.location.hostname.split(".");
  const domains: (string | null)[] = [null];
  for (let i = 0; i < labels.length - 1; i++) {
    const domain = labels.slice(i).join(".");
    domains.push(domain, `.${domain}`);
  }

  for (const name of names) {
    for (const domain of domains) {
      document.cookie =
        `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/` +
        (domain ? `; domain=${domain}` : "");
    }
  }
}
