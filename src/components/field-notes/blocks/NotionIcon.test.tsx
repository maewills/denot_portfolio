/**
 * A page's or a callout's icon (src/components/field-notes/blocks/NotionIcon.tsx):
 * an emoji as text, a picture through the site's /media/ route at the size
 * it is shown.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { MediaRef } from "@/lib/notion/types";
import { NotionIcon } from "./NotionIcon";

const MEDIA: MediaRef = { owner: "page", id: "abc", field: "icon", v: "2026-11-01T00:00:00.000Z", name: "Moon.PNG" };

const img = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  return host.querySelector("img")!;
};

describe("NotionIcon", () => {
  it("draws an emoji as text a screen reader skips", () => {
    expect(renderToStaticMarkup(<NotionIcon icon={{ type: "emoji", emoji: "🎃" }} />)).toBe('<span class="n-icon" aria-hidden="true">🎃</span>');
    expect(renderToStaticMarkup(<NotionIcon icon={{ type: "emoji", emoji: "🎃" }} className="big" />)).toBe('<span class="n-icon big" aria-hidden="true">🎃</span>');
  });

  it("draws a picture from the site's media route, sized for each screen density", () => {
    const el = img(renderToStaticMarkup(<NotionIcon icon={{ type: "image", media: MEDIA }} />));
    const src = el.getAttribute("src")!;
    expect(src).toMatch(/^\/media\/[^/]+\/moon\.png\?w=64$/);
    const base = src.replace(/\?w=64$/, "");
    // 22, 44 and 66 pixels are made at 64, 64 and 128: one width is offered once
    expect(el.getAttribute("srcset")).toBe(`${base}?w=64 1x, ${base}?w=128 2x`);
    expect(el.getAttribute("width")).toBe("22");
    expect(el.getAttribute("height")).toBe("22");
    expect(el.getAttribute("alt")).toBe("");
    expect(el.getAttribute("loading")).toBe("lazy");
    expect(el.className).toBe("n-icon n-icon-image");
  });

  it("takes another size and class", () => {
    const el = img(renderToStaticMarkup(<NotionIcon icon={{ type: "image", media: MEDIA }} size={100} className="page-icon" />));
    expect(el.getAttribute("width")).toBe("100");
    expect(el.getAttribute("src")).toMatch(/\?w=256$/);
    expect(el.className).toBe("n-icon n-icon-image page-icon");
  });
});
