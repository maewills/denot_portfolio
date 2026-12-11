// @vitest-environment node
/**
 * The frame round every page but the home page: nav, the page's own words
 * in a <main> named for analytics, a postmark in the corner, then the leaf
 * pile and the footer strip, all in the words Notion gives.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import type { Words } from "@/lib/copy/words";

const content = vi.hoisted(() => ({ copy: {} as Record<string, string> }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => ({ copy: content.copy }) }));
// the frame's pieces stand in by name, showing the words they are handed
const said = (words: Words) => `stamp:${words["ex.stamp.1"]}`;
vi.mock("@/components/chrome/Nav", () => ({ Nav: ({ words }: { words: Words }) => <nav data-words={said(words)} /> }));
vi.mock("@/components/chrome/Footer", () => ({ Footer: () => <footer /> }));
vi.mock("@/components/UnderLeafSection", () => ({ UnderLeafSection: ({ words }: { words: Words }) => <section data-words={said(words)} /> }));
vi.mock("@/components/Reveal", () => ({ Reveal: ({ children }: { children: ReactNode }) => <div data-reveal="">{children}</div> }));

import { PageFrame } from "./PageFrame";

/** The postmark's ring words, top then bottom, and its date if it has one. */
const postmark = (html: string) => ({
  ring: [...html.matchAll(/<textPath[^>]*>(.*?)<\/textPath>/g)].map(([, text]) => text),
  date: html.match(/<text[^>]*class="postmark-date"[^>]*>(.*?)<\/text>/)?.[1],
});

beforeEach(() => {
  content.copy = {};
});

describe("PageFrame", () => {
  it("sets the page between the nav and the leaf pile, its main named for analytics", async () => {
    const html = renderToStaticMarkup(await PageFrame({ location: "about", children: <p>the page</p> }));
    // the main landmark is where the skip link goes (SkipLink.tsx)
    expect(html).toMatch(/^<nav [^>]*><\/nav><main id="main" class="page-frame" data-ground-clear="" data-track-location="about">/);
    expect(html).toContain('<div data-reveal=""><p>the page</p></div></main><footer></footer><section');
  });

  it("stamps the site's own postmark when the page names none", async () => {
    const html = renderToStaticMarkup(await PageFrame({ location: "cv", children: null }));
    expect(html).toContain('<div class="page-ornaments" aria-hidden="true"><svg class="postmark"');
    expect(postmark(html)).toEqual({ ring: [DEFAULT_COPY["ex.stamp.1"], DEFAULT_COPY["ex.stamp.3"]], date: undefined });
  });

  it("puts a section's own name round the top, the stamp beneath and the day across", async () => {
    const html = renderToStaticMarkup(await PageFrame({ location: "note", postmark: { top: "Field Notes", date: "06.12.26" }, children: null }));
    expect(postmark(html)).toEqual({ ring: ["Field Notes", DEFAULT_COPY["ex.stamp.1"]], date: "06.12.26" });
  });

  it("draws the frame in Notion's words, handed to the nav and the footer strip alike", async () => {
    content.copy = { "ex.stamp.1": "From Notion" };
    const html = renderToStaticMarkup(await PageFrame({ location: "about", children: null }));
    expect(postmark(html).ring[0]).toBe("From Notion");
    const handed = [...html.matchAll(/data-words="([^"]*)"/g)].map(([, words]) => words);
    expect(handed).toHaveLength(2);
    for (const words of handed) expect(words).toBe("stamp:From Notion");
  });
});
