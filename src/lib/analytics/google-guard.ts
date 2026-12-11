/**
 * Once analytics consent is withdrawn, nothing from this page view reaches
 * Google's tag or measurement hosts.
 *
 * gtag.js cannot be unloaded, and `ga-disable-<id>` (ga.ts) stops only new
 * GA4 hits. The tag itself carries on: it still sends a hit it queued with
 * consent, and on one page load in two hundred (its own draw, made as it
 * loads) it reports on itself to googletagmanager.com: as it handles an
 * event (/a), on a timer and as the page goes (/td), and by loading
 * gtag/js again. None of that waits for an event from the site, so none of
 * it can be turned off by what the site tells the tag.
 *
 * So this closes the ways gtag.js sends anything, for Google's hosts alone:
 * an image's, script's or frame's address set in script, sendBeacon and
 * fetch (it uses no XMLHttpRequest). Installed when gtag.js is first
 * fetched, before it runs; closed on "Essential Only", open again on
 * "Accept All" in the same page view. A page whose visitor has not accepted
 * never fetches gtag.js, so it never installs this either.
 */

/** Whole hosts gtag.js sends to, with their subdomains. */
const GOOGLE_TAG_HOSTS = /(^|\.)(googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|googlesyndication\.com|googleadservices\.com|adservice\.google\.com)$/;

/** google.com itself serves much else (a map in a note, say): only the paths gtag.js sends to. */
const GOOGLE_COM = /^(www\.)?google\.com$/;
const GOOGLE_COM_TAG_PATHS = /^\/(ccm|measurement|pagead|rmkt|travel)\//;

/** Whether `address` (absolute, or relative to this page) is one gtag.js sends to. */
export function isGoogleTagAddress(address: string | URL): boolean {
  let url: URL;
  try {
    url = new URL(String(address), window.location.href);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  return GOOGLE_TAG_HOSTS.test(url.hostname) || (GOOGLE_COM.test(url.hostname) && GOOGLE_COM_TAG_PATHS.test(url.pathname));
}

/** Elements whose `src` gtag.js sets: a pixel, a script, a frame. */
const SOURCED = ["HTMLImageElement", "HTMLScriptElement", "HTMLIFrameElement"] as const;

const guard = { installed: false, closed: false };

/** Whether this page's requests to Google's tag hosts are dropped now. */
export function googleClosed(): boolean {
  return guard.closed;
}

/** Drops this page's requests to Google's tag hosts (true) or lets them go again (false). */
export function closeToGoogle(closed: boolean): void {
  guard.closed = closed;
}

const blocked = (address: unknown): boolean => guard.closed && address != null && isGoogleTagAddress(String(address));

/**
 * Puts `descriptor` in place of `object[key]`, where the page lets it be
 * replaced. A sender someone made fixed (an extension, say) keeps sending:
 * a guard that cannot go in must never stop analytics, or the cookie
 * banner's buttons, from working.
 */
function replace(object: object, key: string, descriptor: PropertyDescriptor): void {
  try {
    Object.defineProperty(object, key, descriptor);
  } catch {
    // Left as it is.
  }
}

/**
 * Puts the guard in place, open. Safe to call again: it wraps once. Call
 * before gtag.js runs, so it sends through the guard from its first request.
 */
export function installGoogleGuard(): void {
  if (guard.installed || typeof window === "undefined") return;
  guard.installed = true;

  if (typeof navigator.sendBeacon === "function") {
    const sendBeacon = navigator.sendBeacon.bind(navigator);
    replace(navigator, "sendBeacon", {
      configurable: true,
      writable: true,
      // Dropped, it says sent: told otherwise, gtag.js tries again as an image.
      value: (url: string | URL, data?: BodyInit | null) => (blocked(url) ? true : sendBeacon(url, data)),
    });
  }

  if (typeof window.fetch === "function") {
    const fetch = window.fetch;
    replace(window, "fetch", {
      configurable: true,
      writable: true,
      value: function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
        const url = input instanceof Request ? input.url : input;
        // Dropped, it is answered at once with nothing, as a beacon's would be.
        if (blocked(url)) return Promise.resolve(new Response(null, { status: 204 }));
        return fetch.call(this, input, init);
      },
    });
  }

  for (const name of SOURCED) {
    const proto = window[name]?.prototype;
    const src = proto && Object.getOwnPropertyDescriptor(proto, "src");
    if (!src?.set || !src.get) continue;
    const set = src.set;
    replace(proto, "src", {
      ...src,
      // Dropped, the element keeps no address, so it loads nothing.
      set(this: HTMLElement, value: unknown) {
        if (!blocked(value)) set.call(this, value);
      },
    });
  }
}

/** Tests only: the guard as a fresh page has it, open. What it wrapped stays wrapped. */
export function openGoogleForTests(): void {
  guard.closed = false;
}
