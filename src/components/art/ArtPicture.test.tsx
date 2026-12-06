/**
 * A picture on the Art page set in Notion (src/components/art/ArtPicture.tsx):
 * its Desktop Image, its Mobile Image on a phone when it has one, each at the
 * width it is shown and carrying its size, fetched as it nears the screen.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { NotionArtPicture } from "@/lib/content/art-pictures";
import { ArtPicture, PHONE_SCREENS } from "./ArtPicture";

const SIZES = "(min-width: 768px) 60vw, 92vw";
const ART: NotionArtPicture = {
  desktop: { src: "/media/desk.tok/stage.jpg", width: 1600, height: 900 },
  mobile: { src: "/media/phone.tok/stage-phone.jpg", width: 800, height: 1200 },
  caption: "The stage",
  alt: "A stage under one lamp",
};

function draw(art: NotionArtPicture) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<ArtPicture art={art} sizes={SIZES} />);
  return host.querySelector("picture")!;
}

describe("ArtPicture", () => {
  it("counts a phone's screen as the site's layout does, below 768 pixels", () => {
    expect(PHONE_SCREENS).toBe("(max-width: 767px)");
  });

  it("draws the Desktop Image at every width, lazily, with its size and words", () => {
    const img = draw(ART).querySelector("img")!;
    expect(img.getAttribute("src")).toBe("/media/desk.tok/stage.jpg?w=1280");
    expect(img.getAttribute("srcset")).toContain("/media/desk.tok/stage.jpg?w=640 640w");
    expect(img.getAttribute("sizes")).toBe(SIZES);
    expect(img.getAttribute("alt")).toBe("A stage under one lamp");
    expect(img.getAttribute("width")).toBe("1600");
    expect(img.getAttribute("height")).toBe("900");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("decoding")).toBe("async");
  });

  it("offers the Mobile Image on a phone, ahead of the picture, with its own size", () => {
    const picture = draw(ART);
    const source = picture.querySelector("source")!;
    expect(picture.firstElementChild).toBe(source);
    expect(source.getAttribute("media")).toBe(PHONE_SCREENS);
    expect(source.getAttribute("srcset")).toContain("/media/phone.tok/stage-phone.jpg?w=960 960w");
    expect(source.getAttribute("srcset")).not.toContain("desk.tok");
    expect(source.getAttribute("sizes")).toBe(SIZES);
    expect(source.getAttribute("width")).toBe("800");
    expect(source.getAttribute("height")).toBe("1200");
  });

  it("offers no phone source for a picture without a Mobile Image", () => {
    const picture = draw({ ...ART, mobile: undefined });
    expect(picture.querySelector("source")).toBeNull();
    expect(picture.querySelector("img")).not.toBeNull();
  });

  it("leaves a picture of unknown size without one", () => {
    const img = draw({ ...ART, desktop: { src: "/media/desk.tok/stage.jpg" } }).querySelector("img")!;
    expect(img.hasAttribute("width")).toBe(false);
    expect(img.hasAttribute("height")).toBe(false);
  });
});
