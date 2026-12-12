// @vitest-environment node
/**
 * The root layout: the page's shell (language, season, fonts), the season's
 * boot script first in <head>, her profiles declared as hers, the structured
 * data with her portrait from her Person row, the page and any panel over it
 * inside the error page's words, and the cookie banner's words.
 */
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { Words } from "@/lib/copy/words";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
vi.mock("./fonts", () => ({ fontVariables: "font-one font-two" }));
// the client pieces are tested on their own; here, where they sit and what they are handed
vi.mock("@/components/providers/SmoothScroll", () => ({ SmoothScroll: ({ children }: { children: ReactNode }) => <div data-smooth="">{children}</div> }));
vi.mock("@/components/providers/ErrorWords", () => ({
  ErrorWords: ({ words, children }: { words: Words; children: ReactNode }) => <div data-error-words={JSON.stringify(words)}>{children}</div>,
}));
vi.mock("@/components/consent/CookieConsent", () => ({ CookieConsent: ({ words }: { words: Words }) => <div data-cookie-words={JSON.stringify(words)} /> }));
vi.mock("@/components/providers/AnalyticsProvider", () => ({ AnalyticsProvider: () => <i data-analytics="" /> }));
vi.mock("@/components/providers/HeadKeeper", () => ({ HeadKeeper: () => <i data-head-keeper="" /> }));
vi.mock("@/components/season/SeasonNight", () => ({ SeasonNight: () => null }));
vi.mock("@/components/season/SeasonKeeper", () => ({ SeasonKeeper: () => <i data-keeper="" /> }));
vi.mock("@/components/ornaments/Ornaments", () => ({ OrnamentDefs: () => null }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { SEASON_BOOT_SCRIPT } from "@/lib/season/boot";
import { CONSENT_BOOT_SCRIPT } from "@/lib/analytics/boot";
import { PROFILES } from "@/lib/site/person";
import RootLayout, { generateMetadata, viewport } from "./layout";

function given(over: Partial<SiteContent> = {}) {
  content.current = { notes: [], people: [], copy: {}, pictures: {}, links: {}, workOrder: {}, filed: {}, workPictures: {}, artPictures: {}, artOff: [], ...over };
}

async function draw() {
  return renderToStaticMarkup((await RootLayout({ children: <p id="the-page">page</p>, modal: <p id="the-panel">panel</p> })) as ReactElement);
}

const attr = (html: string, name: string) => JSON.parse(html.match(new RegExp(`${name}="([^"]*)"`))![1].replace(/&quot;/g, '"').replace(/&amp;/g, "&")) as Words;

const structured = (html: string) => {
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1];
  return JSON.parse(json) as { "@graph": { "@type": string; image?: string }[] };
};

describe("the root layout", () => {
  it("is an English page, autumn and undecorated until the boot script says otherwise, with the fonts' classes", async () => {
    given();
    const html = await draw();
    const open = html.match(/<html[^>]*>/)![0];
    expect(open).toContain('lang="en"');
    expect(open).toContain('class="font-one font-two"');
    expect(open).toContain('data-season="autumn"');
    expect(open).toContain('data-deco="off"');
    // the fonts are the site's own (next/font, fonts.ts): no stylesheet is linked for them
    expect([...html.matchAll(/<link[^>]*>/g)].map(([link]) => link).filter((link) => /fonts\./.test(link))).toEqual([]);
  });

  it("runs the season's boot script, then the cookie banner's, before any other script or style in <head>, and declares each of her profiles as hers", async () => {
    given();
    const html = await draw();
    const head = html.match(/<head>([\s\S]*?)<\/head>/)![1];
    // React hoists the <link> tags ahead of it; they draw nothing
    const first = head.replace(/^(<link [^>]*\/>)*/, "");
    expect(first.startsWith(`<script>${SEASON_BOOT_SCRIPT}</script><script>${CONSENT_BOOT_SCRIPT}</script>`)).toBe(true);
    expect(head).toContain("<noscript><style>");
    for (const profile of PROFILES) expect(head).toContain(`<link rel="me" href="${profile.href}"/>`);
  });

  it("keeps one of each head tag across navigations, on every page", async () => {
    given();
    expect((await draw()).match(/data-head-keeper/g)).toHaveLength(1);
  });

  it("puts the skip link first in <body>, in the words Notion has for it, to the page's main landmark", async () => {
    given();
    const body = (await draw()).match(/<body>([\s\S]*)<\/body>/)![1];
    expect(body.startsWith(`<a href="#main" class="skip-link">${DEFAULT_COPY["nav.skip"]}</a>`)).toBe(true);
    given({ copy: { "nav.skip": "Straight to the page" } });
    expect((await draw()).match(/<body>([\s\S]*)<\/body>/)![1]).toMatch(/^<a href="#main" class="skip-link">Straight to the page<\/a>/);
  });

  it("draws the page and the panel over it, inside the error page's words", async () => {
    given({ copy: { "error.title": "Her error title", "cookie.title": "Her cookie title" } });
    const html = await draw();
    const errorAt = html.indexOf("data-error-words");
    expect(errorAt).toBeGreaterThan(-1);
    expect(html.indexOf('id="the-page"')).toBeGreaterThan(errorAt);
    expect(html.indexOf('id="the-panel"')).toBeGreaterThan(html.indexOf('id="the-page"'));
    const errorWords = attr(html, "data-error-words");
    expect(errorWords["error.title"]).toBe("Her error title");
    expect(errorWords["legal.back"]).toBe(DEFAULT_COPY["legal.back"]);
    expect(errorWords["cookie.title"]).toBeUndefined();
    const cookieWords = attr(html, "data-cookie-words");
    expect(cookieWords["cookie.title"]).toBe("Her cookie title");
    expect(cookieWords["error.title"]).toBeUndefined();
  });

  it("tells search engines of her without a portrait while no Person row has one, and with her row's when it does", async () => {
    given();
    const bare = structured(await draw())["@graph"].find((node) => node["@type"] === "Person")!;
    expect(bare.image).toBeUndefined();

    given({ people: [{ name: "Megan Williams", role: "", bio: "", image: { owner: "page", id: "me", field: "cover", v: "1" } }] as SiteContent["people"] });
    const me = structured(await draw())["@graph"].find((node) => node["@type"] === "Person")!;
    expect(me.image).toMatch(/^https:\/\/denot\.app\/media\//);
  });

  it("names the site in its words, Notion's where it has them", async () => {
    given();
    const meta = await generateMetadata();
    expect(meta.title).toBe(DEFAULT_COPY["meta.site.title"]);
    expect(String(meta.metadataBase)).toBe("https://denot.app/");
    given({ copy: { "meta.site.title": "Her own title" } });
    expect((await generateMetadata()).title).toBe("Her own title");
  });

  it("lets a visitor zoom", () => {
    expect(viewport).toMatchObject({ width: "device-width", userScalable: true });
    expect(viewport.maximumScale).toBeGreaterThan(1);
  });
});
