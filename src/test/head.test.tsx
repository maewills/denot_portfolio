/** The helper that shows what React hoists into a page's head. */
import { describe, expect, it } from "vitest";
import { headOf, preloadedImages } from "./head";

describe("headOf", () => {
  it("shows a picture that is neither lazy nor low as a preload in the head", () => {
    // eslint-disable-next-line @next/next/no-img-element -- a bare picture, as React sees one
    const head = headOf(<img src="/a.webp" alt="" />);
    expect(preloadedImages(head)).toEqual(["/a.webp"]);
  });

  it("leaves a lazy picture and a low one out", () => {
    const head = headOf(
      <>
        {/* eslint-disable-next-line @next/next/no-img-element -- a bare picture, as React sees one */}
        <img src="/lazy.webp" alt="" loading="lazy" />
        {/* eslint-disable-next-line @next/next/no-img-element -- a bare picture, as React sees one */}
        <img src="/low.webp" alt="" fetchPriority="low" />
      </>
    );
    expect(preloadedImages(head)).toEqual([]);
  });

  it("names a set by its first address", () => {
    // eslint-disable-next-line @next/next/no-img-element -- a bare picture, as React sees one
    const head = headOf(<img src="/b.webp" srcSet="/b-1.webp 1x, /b-2.webp 2x" alt="" />);
    expect(preloadedImages(head)).toEqual(["/b-1.webp"]);
  });
});
