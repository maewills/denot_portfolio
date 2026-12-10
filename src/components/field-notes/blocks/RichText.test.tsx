/**
 * Notion's rich text as the site draws it (src/components/field-notes/blocks/RichText.tsx):
 * every annotation and colour, links kept on the site or sent to a new tab,
 * unsafe addresses dropped, and mentions of pages, dates and links.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { RichRun } from "@/lib/notion/types";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { makeT } from "@/lib/copy/words";
import { blockLabels, makeContext } from "./context";
import { Anchor, RichText, resolveHref } from "./RichText";
import { plainText } from "@/lib/notion/properties";

const LIVE_ID = "0123456789abcdef0123456789abcdef";
const DASHED = "01234567-89ab-cdef-0123-456789abcdef";
const pageUrl = (id: string) => (id === LIVE_ID ? "/field-notes/live-note" : undefined);
const labels = blockLabels(makeT(DEFAULT_COPY));
const ctx = makeContext([], pageUrl, labels);

const draw = (runs: RichRun[] | undefined) => renderToStaticMarkup(<RichText runs={runs} ctx={ctx} />);
const text = (content: string, extra: Partial<RichRun> = {}): RichRun => ({ type: "text", plain_text: content, text: { content }, ...extra });

describe("RichText", () => {
  it("draws nothing for no runs", () => {
    expect(draw(undefined)).toBe("");
    expect(draw([])).toBe("");
  });

  it("draws plain words as they are, escaped", () => {
    expect(draw([text("a < b"), text(" and more")])).toBe("a &lt; b and more");
  });

  it("falls back to the plain text when a run has no content", () => {
    expect(draw([{ type: "text", plain_text: "only plain" }])).toBe("only plain");
  });

  it("nests every annotation, code innermost and colour outermost", () => {
    const html = draw([
      text("x", { annotations: { code: true, bold: true, italic: true, strikethrough: true, underline: true, color: "red" } }),
    ]);
    expect(html).toBe('<span class="n-c-red"><span class="n-underline"><s><em><strong><code class="n-code-inline">x</code></strong></em></s></span></span>');
  });

  it("gives a highlight room round its words, and drops default or unknown colours", () => {
    expect(draw([text("hi", { annotations: { color: "yellow_background" } })])).toBe('<span class="n-bg-yellow n-bg-run">hi</span>');
    expect(draw([text("plain", { annotations: { color: "default" } })])).toBe("plain");
    expect(draw([text("plain", { annotations: { color: "teal" } })])).toBe("plain");
  });

  it("sends a link to another site to a new tab, and keeps one to this site in the same tab as a path", () => {
    expect(draw([text("out", { text: { content: "out", link: { url: "https://example.com/x" } } })])).toBe(
      '<a href="https://example.com/x" class="n-link" target="_blank" rel="noopener noreferrer">out</a>',
    );
    expect(draw([text("home", { href: "https://denot.app/about" })])).toBe('<a href="/about" class="n-link">home</a>');
  });

  it("wraps an annotated run in its link", () => {
    expect(draw([text("b", { href: "/work", annotations: { bold: true } })])).toBe('<a href="/work" class="n-link"><strong>b</strong></a>');
  });

  it("draws no link for an address that could run a script", () => {
    expect(draw([text("bad", { href: "javascript:alert(1)" })])).toBe("bad");
    expect(draw([text("bad", { href: "data:text/html,hi" })])).toBe("bad");
  });

  it("turns a link to a live note's Notion page into its address here, and a link to any other Notion page into no link", () => {
    expect(draw([text("live", { href: `https://www.notion.so/Live-${LIVE_ID}` })])).toBe('<a href="/field-notes/live-note" class="n-link">live</a>');
    expect(draw([text("private", { href: `https://www.notion.so/Private-${"f".repeat(32)}` })])).toBe("private");
  });

  it("draws an inline equation as MathML", () => {
    const html = draw([{ type: "equation", plain_text: "x^2", equation: { expression: "x^2" } }]);
    expect(html).toMatch(/^<span class="n-equation-inline">.*<math /);
    expect(html).toContain("<msup>");
  });

  describe("mentions", () => {
    const mention = (m: RichRun["mention"], plain = "words", extra: Partial<RichRun> = {}): RichRun => ({ type: "mention", plain_text: plain, mention: m, ...extra });

    it("links a mention of a live note by its undashed ID, and greys one of any other page", () => {
      const seen = vi.fn(pageUrl);
      const html = renderToStaticMarkup(<RichText runs={[mention({ type: "page", page: { id: DASHED } }, "Live note")]} ctx={makeContext([], seen, labels)} />);
      expect(seen).toHaveBeenCalledWith(LIVE_ID);
      expect(html).toBe('<a href="/field-notes/live-note" class="n-link">Live note</a>');
      expect(draw([mention({ type: "page", page: { id: "nope" } }, "Gone")])).toBe('<span class="n-c-gray">Gone</span>');
      expect(draw([mention({ type: "page" }, "No id")])).toBe('<span class="n-c-gray">No id</span>');
    });

    it("marks a date mention with its machine-readable day, when it has one", () => {
      expect(draw([mention({ type: "date", date: { start: "2026-11-04" } }, "4 November")])).toBe('<time dateTime="2026-11-04">4 November</time>');
      expect(draw([mention({ type: "date", date: {} }, "someday")])).toBe("someday");
    });

    it("links a link mention, its address standing in for missing words, and drops an unsafe one", () => {
      expect(draw([mention({ type: "link_mention", link_mention: { url: "https://example.com/a" } }, "Example")])).toBe(
        '<a href="https://example.com/a" class="n-link" target="_blank" rel="noopener noreferrer">Example</a>',
      );
      expect(draw([mention({ type: "link_preview", link_preview: { url: "https://example.com/b" } }, "")])).toContain(">https://example.com/b</a>");
      expect(draw([mention({ type: "link_mention", link_mention: {} }, "from href", { href: "/work" })])).toBe('<a href="/work" class="n-link">from href</a>');
      expect(draw([mention({ type: "link_mention", link_mention: { url: "javascript:x" } }, "unsafe")])).toBe("unsafe");
    });

    it("prints Notion's words for any other mention, never wrapped in the run's link", () => {
      expect(draw([mention({ type: "user", user: {} }, "@Denot", { href: "https://example.com" })])).toBe("@Denot");
    });
  });
});

describe("resolveHref", () => {
  it("resolves through the context's live notes", () => {
    expect(resolveHref(`/${LIVE_ID}`, ctx)).toBe("/field-notes/live-note");
    expect(resolveHref(null, ctx)).toBeUndefined();
    expect(resolveHref("mailto:hi@example.com", ctx)).toBe("mailto:hi@example.com");
  });
});

describe("Anchor", () => {
  it("takes another class, and a new tab only for another site", () => {
    expect(renderToStaticMarkup(<Anchor href="#top" className="x">up</Anchor>)).toBe('<a href="#top" class="x">up</a>');
    expect(renderToStaticMarkup(<Anchor href="https://www.denot.app/">home</Anchor>)).toBe('<a href="https://www.denot.app/" class="n-link">home</a>');
  });
});

describe("plainText", () => {
  it("joins the runs' words, a written run's by its text, missing ones as nothing", () => {
    expect(plainText([{ plain_text: "a " }, {}, { plain_text: "b" }])).toBe("a b");
    expect(plainText([{ text: { content: "written" } }])).toBe("written");
    expect(plainText(undefined)).toBe("");
  });
});
