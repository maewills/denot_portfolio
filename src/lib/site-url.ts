/**
 * The site's own address, for absolute links (feeds, share cards, structured
 * data), how words are read as an address at all, and how one address is told
 * to be on the same site as another. In a module of its own, importing
 * nothing, so every layer can read it.
 */
export const SITE_URL = "https://denot.app";

/**
 * The language a share card says the site is in: British English, as it is
 * written, from London (and as the sister sites say, en-GB). Open Graph
 * spells it with an underscore.
 */
export const OG_LOCALE = "en_GB";

/**
 * `text` read as an address (against `base`, if given), or null when it is
 * not one: the one way the site asks. URL.parse where the browser has it;
 * an older one (Safari before 18, Chrome before 126) only has the
 * constructor, whose throw means the same.
 */
export function parseUrl(text: string, base?: string | URL): URL | null {
  if (typeof URL.parse === "function") return URL.parse(text, base);
  try {
    return new URL(text, base);
  } catch {
    return null;
  }
}

/** Percent-encoded words (a path segment, a file name) decoded, or kept as
 *  they came when they are not valid percent-encoding (a "%" that escapes
 *  nothing): the one way the site decodes them. */
export function decodedOrRaw(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** An address's host as a link names it: "www.example.com" is "example.com". */
export const bareHost = (url: URL): string => url.hostname.replace(/^www\./, "");

/** Whether two addresses are on the same site: the same host, with or
 *  without "www." on either side. */
export const sameSite = (a: URL, b: URL): boolean => bareHost(a) === bareHost(b);
