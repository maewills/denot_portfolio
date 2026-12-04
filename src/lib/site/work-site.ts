/**
 * Where a piece of work links out to, from its `.url` and `.site` slots
 * (src/lib/copy/projects.ts, src/lib/copy/pages.ts): the web only, so a slot
 * reworded in Notion can never make the link run a script, and named by its
 * host when its words are empty.
 *
 * Imports nothing that reaches the server alone: the book, a client
 * component, links out with it.
 */

/** An address the work may link out to: http or https, and nothing else. */
export function webAddress(raw: string | undefined): string | undefined {
  const href = (raw ?? "").trim()
  // a tab or a line break inside an address is dropped by a browser, and a
  // space has no place in one: either means it is not what it looks like
  if (/[\u0000- \u007f]/.test(href)) return undefined
  try {
    const url = new URL(href)
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname ? href : undefined
  } catch {
    return undefined
  }
}

/** How a link names the place it goes: its host, without "www.". */
export function hostOf(href: string): string {
  return new URL(href).hostname.replace(/^www\./, "")
}

/** The live work, from its slots' words: none when the address is empty or
 *  not on the web. */
export function siteOf(url: string, label: string): { url: string; label: string } | undefined {
  const href = webAddress(url)
  return href ? { url: href, label: label.trim() || hostOf(href) } : undefined
}
