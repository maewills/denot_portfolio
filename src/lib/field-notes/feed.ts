/**
 * Field Notes as an RSS 2.0 feed (/field-notes/rss.xml): every live note,
 * newest first, with its description, date, author and tags.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/feed.ts).
 *
 * Pure: it takes the notes and the site's address and returns the XML.
 */
import type { FieldNote } from "@/lib/notion/rows";
import { FIELD_NOTES_PATH, noteDate } from "./select";

/** Escaped for XML, with the control characters XML 1.0 cannot hold at all
 *  (a stray one pasted into a title would make the whole feed unreadable)
 *  taken out. */
export const escapeXml = (s: string): string =>
  s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** A Notion date as RFC 822, the only date RSS accepts. */
export function rfc822(iso: string): string {
  const at = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  return Number.isNaN(at.getTime()) ? new Date(0).toUTCString() : at.toUTCString();
}

export function rssFeed({
  title,
  description,
  siteUrl,
  author,
  notes,
}: {
  title: string;
  description: string;
  siteUrl: string;
  author: string;
  notes: FieldNote[];
}): string {
  const items = notes
    .map((note) => {
      const url = `${siteUrl}${FIELD_NOTES_PATH}/${note.slug}`;
      return [
        "    <item>",
        `      <title>${escapeXml(note.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `      <pubDate>${rfc822(noteDate(note))}</pubDate>`,
        note.description ? `      <description>${escapeXml(note.description)}</description>` : null,
        `      <dc:creator>${escapeXml(note.author || author)}</dc:creator>`,
        ...note.tags.map((t) => `      <category>${escapeXml(t.name)}</category>`),
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");
  const latest = notes[0] ? rfc822(noteDate(notes[0])) : new Date(0).toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${escapeXml(`${siteUrl}${FIELD_NOTES_PATH}`)}</link>
    <description>${escapeXml(description)}</description>
    <language>en</language>
    <lastBuildDate>${latest}</lastBuildDate>
    <atom:link href="${escapeXml(`${siteUrl}${FIELD_NOTES_PATH}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}
