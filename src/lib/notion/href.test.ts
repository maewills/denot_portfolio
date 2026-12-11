// @vitest-environment node
/**
 * Where a link in Notion's text goes on this site (href.ts, links.ts): never
 * into somebody's Notion workspace, never to an address that could run a
 * script, and to this site's own pages by their path.
 */
import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/site-url";
import { NEW_TAB, leavesSite, notionHref, outsideLink, safeHref } from "./href";
import { NOTION_APP, notionPageIdFromHref, sitePathFromHref } from "./links";

const ID = "1f16a2b3c4d5e6f708192a3b4c5d6e7f";
const DASHED = "1f16a2b3-c4d5-e6f7-0819-2a3b4c5d6e7f";

describe("safeHref", () => {
  it.each([
    ["https://example.com/a?b=c#d", "https://example.com/a?b=c#d"],
    ["HTTP://EXAMPLE.COM", "HTTP://EXAMPLE.COM"],
    ["  https://example.com  ", "https://example.com"],
    ["mailto:hello@example.com", "mailto:hello@example.com"],
    ["tel:+15555550100", "tel:+15555550100"],
    ["/work/sapling", "/work/sapling"],
    ["/", "/"],
    ["#the-end", "#the-end"],
  ])("lets %j through as %j", (raw, href) => {
    expect(safeHref(raw)).toBe(href);
  });

  it.each([
    ["javascript:alert(1)"],
    ["JaVaScRiPt:alert(1)"],
    ["data:text/html,<script>alert(1)</script>"],
    ["vbscript:msgbox(1)"],
    ["ftp://example.com/file"],
    // leave the site while looking like a path on it
    ["//evil.example"],
    ["/\\evil.example"],
    ["/\t/evil.example"],
    ["/\n/evil.example"],
    ["https://exa\u0000mple.com"],
    ["https://"],
    ["https:// example.com"],
    ["mailto:"],
    ["#"],
    ["example.com"],
    [""],
    ["   "],
  ])("refuses %j", (raw) => {
    expect(safeHref(raw)).toBeUndefined();
  });
});

describe("notionPageIdFromHref", () => {
  it.each([
    [`/${ID}`, ID],
    [`/${ID.toUpperCase()}`, ID],
    [`/${ID}#block`, ID],
    [`https://www.notion.so/${ID}`, ID],
    [`https://www.notion.so/workspace/Some-Page-${ID}`, ID],
    [`https://app.notion.com/p/${ID}?pvs=4`, ID],
    [`https://her.notion.site/Title-${ID}`, ID],
  ])("reads the page in %j", (href, id) => {
    expect(notionPageIdFromHref(href)).toBe(id);
  });

  it.each([["/work/sapling"], [`https://example.com/${ID}`], [`https://notnotion.so/${ID}`], [`https://notion.so.evil.example/${ID}`], [`/${ID}extra`], [`/${DASHED}`], ["https://www.notion.so/"]])("finds no page in %j", (href) => {
    expect(notionPageIdFromHref(href)).toBeUndefined();
  });
});

describe("sitePathFromHref", () => {
  it.each([
    [`${SITE_URL}/cv`, "/cv"],
    [`${SITE_URL.replace("https://", "https://www.")}/art?x=1#y`, "/art?x=1#y"],
    [`${SITE_URL.toUpperCase()}/links`, "/links"],
    [`${NOTION_APP}/pricing`, "/pricing"],
  ])("turns %j back into its path, %j", (href, path) => {
    expect(sitePathFromHref(href, SITE_URL)).toBe(path);
  });

  it.each([["https://example.com/cv"], ["mailto:a@denot.app"], ["/cv"], ["not a url"], ["https://notion.com/pricing"]])("leaves %j alone", (href) => {
    expect(sitePathFromHref(href, SITE_URL)).toBeUndefined();
  });

  it("is undefined when the site's own address cannot be read", () => {
    expect(sitePathFromHref(`${SITE_URL}/cv`, "nowhere")).toBeUndefined();
  });
});

describe("notionHref", () => {
  const live = (id: string) => (id === ID ? "/field-notes/a-live-note" : undefined);

  it("sends a link to a live note to the note's page here", () => {
    expect(notionHref(`https://www.notion.so/Note-${ID}`, live)).toBe("/field-notes/a-live-note");
    expect(notionHref(` /${ID} `, live)).toBe("/field-notes/a-live-note");
  });

  it("makes a link to any other Notion page no link at all, never an address in her workspace", () => {
    expect(notionHref(`https://www.notion.so/Draft-${"0".repeat(32)}`, live)).toBeUndefined();
  });

  it("sends a link to this site, or a path Notion kept on its app, to the path", () => {
    expect(notionHref(`${SITE_URL}/work#sapling`, live)).toBe("/work#sapling");
    expect(notionHref(`${NOTION_APP}/about`, live)).toBe("/about");
  });

  it("lets the web through and nothing that could run a script", () => {
    expect(notionHref("https://example.com/x", live)).toBe("https://example.com/x");
    expect(notionHref("javascript:alert(1)", live)).toBeUndefined();
    expect(notionHref(null, live)).toBeUndefined();
    expect(notionHref(undefined, live)).toBeUndefined();
    expect(notionHref("", live)).toBeUndefined();
  });
});

describe("leavesSite and outsideLink", () => {
  it.each([
    ["https://example.com", true],
    ["//example.com/x", true],
    ["http://sub.denot.app", true],
    [`${SITE_URL}/cv`, false],
    [SITE_URL.replace("https://", "https://www."), false],
    ["/cv", false],
    ["#top", false],
    ["mailto:hello@example.com", false],
    ["https://[bad", false],
  ])("%j leaves the site: %s", (href, leaves) => {
    expect(leavesSite(href)).toBe(leaves);
    expect(outsideLink(href)).toEqual(leaves ? NEW_TAB : {});
  });

  it("opens another site in a new tab, handing it neither the opener nor the referrer", () => {
    expect(NEW_TAB).toEqual({ target: "_blank", rel: "noopener noreferrer" });
  });
});
