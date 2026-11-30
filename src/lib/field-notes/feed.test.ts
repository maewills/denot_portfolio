import { describe, expect, it } from "vitest";

import type { FieldNote } from "@/lib/notion/posts";
import { escapeXml, rfc822, rssFeed } from "./feed";

const note = (over: Partial<FieldNote>): FieldNote => ({
  id: "1",
  title: "T",
  slug: "t",
  description: "",
  created: "2026-01-01T00:00:00.000Z",
  lastEdited: "2026-01-01T00:00:00.000Z",
  tags: [],
  featured: false,
  font: "default",
  fullWidth: false,
  ...over,
});

describe("rssFeed", () => {
  const xml = rssFeed({
    title: "Field Notes — Denot",
    description: "Notes & things",
    siteUrl: "https://denot.app",
    author: "Megan Williams",
    notes: [
      note({ title: "Grids <and> \"ghosts\"", slug: "grids", date: "2026-10-31", description: "A & B", tags: [{ name: "Design", color: "purple" }] }),
      note({ title: "Guest", slug: "guest", author: "A Guest", date: "2026-10-01" }),
    ],
  });

  it("is RSS 2.0 with the channel's self link", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<atom:link href="https://denot.app/field-notes/rss.xml" rel="self"');
    expect(xml).toContain("<link>https://denot.app/field-notes</link>");
    expect(xml).toContain("<description>Notes &amp; things</description>");
  });

  it("escapes every note's words and dates it in RFC 822", () => {
    expect(xml).toContain("<title>Grids &lt;and&gt; &quot;ghosts&quot;</title>");
    expect(xml).toContain("<guid isPermaLink=\"true\">https://denot.app/field-notes/grids</guid>");
    expect(xml).toContain("<pubDate>Sat, 31 Oct 2026 00:00:00 GMT</pubDate>");
    expect(xml).toContain("<category>Design</category>");
    expect(xml).toContain("<lastBuildDate>Sat, 31 Oct 2026 00:00:00 GMT</lastBuildDate>");
  });

  it("credits each note's own author, else the site's", () => {
    expect(xml).toContain("<dc:creator>Megan Williams</dc:creator>");
    expect(xml).toContain("<dc:creator>A Guest</dc:creator>");
  });

  it("drops characters XML cannot hold", () => {
    expect(escapeXml("a\u0000b\u001Fc")).toBe("abc");
    expect(rfc822("not a date")).toBe(new Date(0).toUTCString());
  });
});
