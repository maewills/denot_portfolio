// @vitest-environment node
/**
 * The drawn share card: 1200 by 630, her name, the four roles, her job and
 * town, the site's name and address, all in Site Copy's words.
 */
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";

const drawn = vi.hoisted(() => ({ element: undefined as unknown, options: undefined as unknown }));
vi.mock("next/og", () => ({
  ImageResponse: class extends Response {
    constructor(element: unknown, options: unknown) {
      super("png");
      drawn.element = element;
      drawn.options = options;
    }
  },
}));
const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { PERSON } from "@/lib/site/person";
import { GET, revalidate } from "./route";

function given(copy: Record<string, string> = {}) {
  content.current = { notes: [], people: [], copy, pictures: {}, links: {}, workOrder: {}, workWords: {}, workPictures: {}, artPictures: {}, artOff: [] };
}

async function card() {
  const response = await GET();
  const html = renderToStaticMarkup(drawn.element as ReactElement);
  return { response, text: html.replace(/<[^>]+>/g, "\n").split("\n").map((s) => s.trim()).filter(Boolean) };
}

describe("GET /opengraph-image", () => {
  it("draws a 1200 by 630 card, again within the minute", async () => {
    given();
    const { response } = await card();
    expect(response).toBeInstanceOf(Response);
    expect(drawn.options).toEqual({ width: 1200, height: 630 });
    expect(revalidate).toBe(60);
  });

  it("names the site in capitals, her, her roles, her job and town, and the site's address", async () => {
    given();
    const { text } = await card();
    expect(text).toEqual([
      DEFAULT_COPY["meta.site.name"].toUpperCase(),
      DEFAULT_COPY["meta.site.author"],
      PERSON.roles.join("  ·  "),
      `${PERSON.jobTitle}, ${DEFAULT_COPY["jsonld.person.locality"]}`,
      DEFAULT_COPY["links.ui.home"],
    ]);
  });

  it("uses Notion's words for each slot it has", async () => {
    given({ "meta.site.name": "Studio", "meta.site.author": "Her Name", "jsonld.person.locality": "Margate" });
    const { text } = await card();
    expect(text[0]).toBe("STUDIO");
    expect(text[1]).toBe("Her Name");
    expect(text[3]).toBe(`${PERSON.jobTitle}, Margate`);
  });
});
