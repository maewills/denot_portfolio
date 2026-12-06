/**
 * Where a link in Notion's text goes on this site, so a reader is never sent
 * into somebody's private Notion workspace or to an address that could run
 * a script. Ported from REPO THEM (github.com/maewills/repo-them-cms,
 * lib/notion/href.ts and lib/inline-links.ts).
 *
 * A link to another Notion page becomes that page's address here when it is a
 * live note, and no link at all when it is not. A link to one of this site's
 * own pages, as its full address or as a path Notion kept on its app, becomes
 * the path (./links.ts). Anything else must pass `safeHref`.
 */
import { SITE_URL } from "@/lib/site-url";
import { notionPageIdFromHref, sitePathFromHref } from "./links";

/**
 * An address a link may go to: the web, mail, a phone, a path on this site
 * or an anchor on this page. Anything else (javascript:, data:, a scheme
 * nobody knows) is no link at all.
 */
export function safeHref(raw: string): string | undefined {
  const href = raw.trim();
  // a browser drops a tab or a line break inside an address, so "/\t/host"
  // is "//host"; and it reads "/\host" as "//host" too: both leave the site
  // while looking like a path on it
  if (/[\u0000-\u001f\u007f]/.test(href)) return undefined;
  if (/^https?:\/\/[^/\s]/i.test(href)) return href;
  if (/^(mailto|tel):\S/i.test(href)) return href;
  if (/^\/(?![/\\])/.test(href) || /^#\S/.test(href)) return href;
  return undefined;
}

/** `pageUrl` gives the address of a live note by its Notion ID. */
export function notionHref(href: string | null | undefined, pageUrl: (notionId: string) => string | undefined): string | undefined {
  if (!href) return undefined;
  const notionId = notionPageIdFromHref(href.trim());
  if (notionId) return pageUrl(notionId);
  return safeHref(sitePathFromHref(href, SITE_URL) ?? href);
}

/** The attributes a link to another site takes: a new tab, and neither
 *  `window.opener` nor the page it came from handed to the other site. */
export const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Whether `href` goes to another site. */
export function leavesSite(href: string): boolean {
  if (!/^(https?:)?\/\//i.test(href.trim())) return false;
  try {
    return new URL(href.trim(), SITE_URL).host.replace(/^www\./, "") !== new URL(SITE_URL).host;
  } catch {
    return false;
  }
}

/** Spread onto an `<a>`: a new tab for another site, nothing otherwise. */
export const outsideLink = (href: string): Partial<typeof NEW_TAB> => (leavesSite(href) ? NEW_TAB : {});
