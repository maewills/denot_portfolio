/**
 * Addresses on the web, as the site links out to them: the web only, so a
 * slot reworded in Notion can never make a link run a script, and a link with
 * no words of its own named by its host. A piece of work's link comes from
 * its `.url` and `.site` slots (src/lib/copy/projects.ts, src/lib/copy/profile.ts).
 *
 * Imports nothing that reaches the server alone: the book, a client
 * component, links out with it.
 */

import { bareHost } from "@/lib/site-url";

/** An address the work may link out to: http or https, and nothing else. */
export function webAddress(raw: string | undefined): string | undefined {
  const href = (raw ?? "").trim();
  // a tab or a line break inside an address is dropped by a browser, and a
  // space has no place in one: either means it is not what it looks like
  if (/[\u0000- \u007f]/.test(href)) return undefined;
  try {
    const url = new URL(href);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname ? href : undefined;
  } catch {
    return undefined;
  }
}

/** How a link names the place it goes: "https://www.example.com/a/b" is
 *  "example.com". Words that are not an address are given back as they are. */
export function hostOf(raw: string): string {
  try {
    return bareHost(new URL(raw));
  } catch {
    return raw;
  }
}

/** The live work, from its slots' words: none when the address is empty or
 *  not on the web. */
export function siteOf(url: string, label: string): { url: string; label: string } | undefined {
  const href = webAddress(url);
  return href ? { url: href, label: label.trim() || hostOf(href) } : undefined;
}
