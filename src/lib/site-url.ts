/**
 * The site's own address, for absolute links (feeds, share cards, structured
 * data), and how one address is told to be on the same site as another. In a
 * module of its own, importing nothing, so every layer can read it.
 */
export const SITE_URL = "https://denot.app";

/** An address's host as a link names it: "www.example.com" is "example.com". */
export const bareHost = (url: URL): string => url.hostname.replace(/^www\./, "");

/** Whether two addresses are on the same site: the same host, with or
 *  without "www." on either side. */
export const sameSite = (a: URL, b: URL): boolean => bareHost(a) === bareHost(b);
