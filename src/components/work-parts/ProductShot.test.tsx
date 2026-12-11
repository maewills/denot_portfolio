/**
 * How a product screenshot loads (src/components/work-parts/ProductShot.tsx):
 * a case study's first picture (`lead`) at once and before the others, a
 * turning page's copies at once, every other one only as it nears the screen.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ProductShot } from "./ProductShot";
import { StudyShots } from "@/components/case-study/StudyParts";

const remote = { src: "/media/abc/shot.png", alt: "The home screen", remote: true } as const;
const local = { src: "/work/starboard-desktop.jpg", alt: "The home screen", width: 1600, height: 1000 } as const;

const img = (html: string) => {
  const tag = html.match(/<img[^>]*>/)?.[0] ?? "";
  const attr = (name: string) => tag.match(new RegExp(` ${name}="([^"]*)"`))?.[1];
  return { loading: attr("loading"), priority: attr("fetchPriority") ?? attr("fetchpriority") };
};

describe("ProductShot", () => {
  it.each([
    ["a picture uploaded in Notion", remote],
    ["a picture in the code", local],
  ])("loads %s that leads its page at once, before the rest", (_, shot) => {
    expect(img(renderToStaticMarkup(<ProductShot shots={{ desktop: shot }} device="desktop" soon="Soon" lead />))).toEqual({ loading: "eager", priority: "high" });
  });

  it.each([
    ["a picture uploaded in Notion", remote],
    ["a picture in the code", local],
  ])("loads %s on a turning page at once, at no special priority", (_, shot) => {
    expect(img(renderToStaticMarkup(<ProductShot shots={{ phone: shot }} device="phone" soon="Soon" eager />))).toEqual({ loading: "eager", priority: undefined });
  });

  it.each([
    ["a picture uploaded in Notion", remote],
    ["a picture in the code", local],
  ])("leaves %s anywhere else until it nears the screen", (_, shot) => {
    expect(img(renderToStaticMarkup(<ProductShot shots={{ desktop: shot }} device="desktop" soon="Soon" />))).toEqual({ loading: "lazy", priority: undefined });
  });

  it("gives a case study's own page one picture first: the browser's, the phone's at once beside it", () => {
    const html = renderToStaticMarkup(<StudyShots shots={{ desktop: remote, phone: remote }} soon="Soon" visit={undefined} lead />);
    const tags = html.match(/<img[^>]*>/g) ?? [];
    expect(tags).toHaveLength(2);
    expect(tags.map((tag) => img(tag))).toEqual([{ loading: "eager", priority: "high" }, { loading: "eager", priority: undefined }]);
    // in the panel over the home page, the first screen is the home page's: both wait
    const panel = renderToStaticMarkup(<StudyShots shots={{ desktop: remote, phone: remote }} soon="Soon" visit={undefined} />);
    expect((panel.match(/<img[^>]*>/g) ?? []).map((tag) => img(tag))).toEqual([{ loading: "lazy", priority: undefined }, { loading: "lazy", priority: undefined }]);
  });
});
