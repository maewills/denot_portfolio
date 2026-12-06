/**
 * Links from Notion's text to this site's own pages.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/notion/links.ts).
 *
 * Notion's API takes only a full address for a link, and Notion keeps a link
 * written as a path (/pricing) as one on its own app
 * (https://app.notion.com/pricing). So a link to one of this site's pages
 * reaches the site in one of three forms: the path itself, the path on
 * Notion's app, or the site's own full address. `sitePathFromHref` turns the
 * last two back into the path, which keeps a reader on the deployment they
 * are reading (a preview stays a preview) and in the same tab.
 *
 * Imports only how two addresses are told apart (src/lib/site-url.ts, which
 * imports nothing), by a relative path, so it loads as it is anywhere.
 */

import { sameSite } from "../site-url";

/** Where Notion keeps a path written as a link. */
export const NOTION_APP = "https://app.notion.com";

/**
 * The path of a link to this site, or undefined for a link elsewhere. Read
 * after a link to a Notion page has been recognised (a Notion page's address
 * carries its ID; a path kept on Notion's app does not), so a link here is
 * never one to a Notion page.
 */
export function sitePathFromHref(href: string, siteUrl: string): string | undefined {
  let url: URL;
  let site: URL;
  try {
    url = new URL(href.trim());
    site = new URL(siteUrl);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
  const own = sameSite(url, site);
  const keptByNotion = url.origin === NOTION_APP;
  return own || keptByNotion ? `${url.pathname}${url.search}${url.hash}` : undefined;
}

/** A Notion page ID out of a link Notion wrote: "/1f16…85", or a page's
 *  address on notion.so, notion.com or a published <workspace>.notion.site. */
export function notionPageIdFromHref(href: string): string | undefined {
  const m =
    href.match(/^\/([0-9a-f]{32})(?:[?#].*)?$/i) ??
    href.match(/^https?:\/\/(?:[a-z0-9-]+\.)*notion\.(?:so|site|com)\/(?:.*?[-/])?([0-9a-f]{32})(?:[?#].*)?$/i);
  return m?.[1]?.toLowerCase();
}
