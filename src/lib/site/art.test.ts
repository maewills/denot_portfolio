// @vitest-environment node
/**
 * Her art elsewhere, under the Art page's title (./art.ts, ELSEWHERE): her
 * YouTube and her Etsy shop, where each button goes, and what search engines
 * and AI assistants are told of them (./jsonld.ts, ./llms.ts).
 */
import { describe, expect, it } from "vitest";

import { hasIcon } from "@/components/SocialIcon";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";

import { ELSEWHERE, elsewhereUrl } from "./art";
import { artJsonLd } from "./jsonld";
import { llmsText } from "./llms";

const YOUTUBE = "https://youtu.be/UqOwXgdIz-o";
const ETSY = "https://ilfuoco.etsy.com/";

describe("her art elsewhere", () => {
  it("is her YouTube, then her Etsy shop, at the addresses she gave", () => {
    expect(ELSEWHERE.map(({ id }) => id)).toEqual(["youtube", "etsy"]);
    expect(elsewhereUrl("youtube", undefined)).toBe(YOUTUBE);
    expect(elsewhereUrl("etsy", {})).toBe(ETSY);
    // the share tag YouTube adds to a copied link is not part of the address
    for (const { url } of ELSEWHERE) expect(new URL(url).searchParams.has("si"), url).toBe(false);
  });

  it("gives every place its mark, and words for its button", () => {
    for (const { id } of ELSEWHERE) {
      expect(hasIcon(id), id).toBe(true);
      expect(DEFAULT_COPY[`art.link.${id}`], id).toBeTruthy();
    }
    expect(DEFAULT_COPY["art.link.youtube"]).toBe("Watch on YouTube");
    expect(DEFAULT_COPY["art.link.etsy"]).toBe("Shop on Etsy");
    expect(DEFAULT_COPY["art.ui.newTab"]).toContain("{label}");
  });

  it("goes where the slot's row in Notion moves it, on that place's own site", () => {
    const moved = (id: "youtube" | "etsy", link: string) => elsewhereUrl(id, { [`art.link.${id}`]: link });
    expect(moved("youtube", "https://www.youtube.com/@ilfuoco")).toBe("https://www.youtube.com/@ilfuoco");
    expect(moved("youtube", " https://youtube.com/@ilfuoco ")).toBe("https://youtube.com/@ilfuoco");
    expect(moved("youtube", "https://m.youtube.com/@ilfuoco")).toBe("https://m.youtube.com/@ilfuoco");
    expect(moved("youtube", "https://youtu.be/abc")).toBe("https://youtu.be/abc");
    expect(moved("etsy", "https://www.etsy.com/shop/IlFuoco")).toBe("https://www.etsy.com/shop/IlFuoco");
    expect(moved("etsy", "https://etsy.com/shop/IlFuoco")).toBe("https://etsy.com/shop/IlFuoco");
    expect(moved("etsy", "https://another.etsy.com")).toBe("https://another.etsy.com/");
  });

  it("leaves YouTube's share tag off a link pasted into Notion, and keeps the rest of it", () => {
    expect(elsewhereUrl("youtube", { "art.link.youtube": "https://youtu.be/UqOwXgdIz-o?si=AbCdEf123456" })).toBe(YOUTUBE);
    expect(elsewhereUrl("youtube", { "art.link.youtube": "https://www.youtube.com/watch?v=UqOwXgdIz-o&si=x&t=42" })).toBe(
      "https://www.youtube.com/watch?v=UqOwXgdIz-o&t=42",
    );
  });

  it("never sends anyone elsewhere on a slip: the address here stands instead", () => {
    const slips = [
      "http://www.youtube.com/@ilfuoco",
      "https://youtube.com.evil.example/@ilfuoco",
      "https://notyoutube.com/@ilfuoco",
      "https://etsy.com/shop/IlFuoco",
      "https://vimeo.com/ilfuoco",
      "javascript:alert(1)",
      "youtube.com/@ilfuoco",
      "",
    ];
    for (const slip of slips) expect(elsewhereUrl("youtube", { "art.link.youtube": slip }), slip).toBe(YOUTUBE);
    for (const slip of ["https://etsy.com.evil.example/shop/x", "https://notetsy.com/shop/x", "http://ilfuoco.etsy.com", "https://youtu.be/UqOwXgdIz-o"]) {
      expect(elsewhereUrl("etsy", { "art.link.etsy": slip }), slip).toBe(ETSY);
    }
    // one place's row never moves the other
    expect(elsewhereUrl("etsy", { "art.link.youtube": "https://www.youtube.com/@ilfuoco" })).toBe(ETSY);
  });

  it("tells search engines the Art page links to them, and says nothing when it is given none", () => {
    const [collection] = artJsonLd({}, [], [YOUTUBE, ETSY]) as Record<string, unknown>[];
    expect(collection.relatedLink).toEqual([YOUTUBE, ETSY]);
    const [bare] = artJsonLd({}) as Record<string, unknown>[];
    expect(bare).not.toHaveProperty("relatedLink");
  });

  it("lists them in llms.txt in the page's words, at Notion's address where it has one", () => {
    const text = llmsText({});
    expect(text).toContain(`## Her art elsewhere\n\n- [Watch on YouTube](${YOUTUBE})\n- [Shop on Etsy](${ETSY})\n`);
    const fromNotion = llmsText({ "art.link.etsy": "Buy a print", "art.ui.elsewhere": "Find the art" }, [], {}, { "art.link.youtube": "https://www.youtube.com/@ilfuoco" });
    expect(fromNotion).toContain("## Find the art\n\n- [Watch on YouTube](https://www.youtube.com/@ilfuoco)\n- [Buy a print](https://ilfuoco.etsy.com/)\n");
  });
});
