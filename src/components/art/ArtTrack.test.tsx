/**
 * A track in a frame on the Art page (src/components/art/ArtTrack.tsx): its
 * cover, from this site, and a play button until pressed, nothing from
 * Bandcamp on the page before then; then Bandcamp's player in the same box,
 * with the keyboard; and a link to the track where there is no player.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import type { FramedTrack } from "@/lib/content/bandcamp-tracks";
import { ArtTrack } from "./ArtTrack";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const URL_ = "https://jungrdryas.bandcamp.com/track/tonights-a-drum";
const PLAYER = "https://bandcamp.com/EmbeddedPlayer/track=2024000002/size=large/bgcol=fbf3dc/linkcol=c4520a/tracklist=false/transparent=true/";
const COVER = "/media/abc.def/tonights-a-drum.jpg";
const LABEL = "Listen to Tonight’s a drum";

/** The name a screen reader gives a control named by its content: its words, in order, each part apart. */
const nameOf = (el: Element) =>
  [...el.querySelectorAll(".sr-only, .pg-track-artist, .pg-track-from")].map((part) => part.textContent).join(" ");

let root: Root | null = null;

function render(track: Partial<FramedTrack> = {}, label = LABEL) {
  const host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  const framed: FramedTrack = { url: URL_, caption: "Tonight’s a drum", player: PLAYER, cover: COVER, ...track };
  act(() => root!.render(<ArtTrack track={framed} artist="Birdie Jung" from="Plays from Bandcamp" label={label} sizes="22rem" />));
  return host;
}

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
});

describe("ArtTrack", () => {
  it("shows the track's cover, from this site, and a play button named for the track, whose it is and where it plays from", () => {
    const host = render();
    const button = host.querySelector("button")!;
    expect(button.getAttribute("type")).toBe("button");
    // named by its content: what it does, unseen, then the words on it (WCAG 2.5.3), with no label over them
    expect(button.hasAttribute("aria-label")).toBe(false);
    expect(button.querySelector(".sr-only")?.textContent).toBe(LABEL);
    expect(nameOf(button)).toBe(`${LABEL} Birdie Jung Plays from Bandcamp`);
    const cover = button.querySelector<HTMLImageElement>(".pg-track-cover img")!;
    // through the media route, at the width it is shown
    expect(cover.getAttribute("src")).toMatch(/^\/media\/abc\.def\/tonights-a-drum\.jpg\?w=\d+$/);
    expect(cover.getAttribute("srcset")).toContain(`${COVER}?w=`);
    expect(cover.getAttribute("sizes")).toBe("22rem");
    expect(cover.getAttribute("alt")).toBe("");
    expect([cover.getAttribute("width"), cover.getAttribute("height")]).toEqual(["700", "700"]);
    // whose it is and where it plays from, on the frame's paper: part of the button's name
    const band = button.querySelector(".pg-track-band")!;
    expect(band.hasAttribute("aria-hidden")).toBe(false);
    expect(band.querySelector(".pg-track-artist")?.textContent).toBe("Birdie Jung");
    expect(band.querySelector(".pg-track-from")?.textContent).toBe("Plays from Bandcamp");
    expect(button.querySelector(".pg-video-mark")?.getAttribute("aria-hidden")).toBe("true");
    // nothing of Bandcamp's is on the page yet: no player, no address outside this site
    expect(host.querySelector("iframe")).toBeNull();
    expect(host.innerHTML).not.toMatch(/https?:\/\/|bandcamp\.com|bcbits/i);
  });

  it("plays Bandcamp's player in the same box once pressed, and hands it the keyboard", () => {
    const host = render();
    act(() => host.querySelector("button")!.click());
    const player = host.querySelector("iframe")!;
    expect(player.getAttribute("src")).toBe(PLAYER);
    expect(player.getAttribute("title")).toBe("Tonight’s a drum");
    expect(player.getAttribute("allow")).toContain("autoplay");
    expect(player.getAttribute("referrerpolicy")).toBe("strict-origin-when-cross-origin");
    expect(host.querySelector("button")).toBeNull();
    expect(host.querySelector(".pg-track")!.hasAttribute("data-playing")).toBe(true);
    // the box it fills is the frame's: the same element, so nothing on the page moves
    expect(player.parentElement).toBe(host.querySelector(".pg-track"));
    expect(document.activeElement).toBe(player);
  });

  it("draws a record on the frame's paper for a track whose cover Bandcamp has not said", () => {
    const host = render({ cover: undefined });
    expect(host.querySelector("button img")).toBeNull();
    const disc = host.querySelector("button svg.pg-track-disc")!;
    expect(disc.getAttribute("aria-hidden")).toBe("true");
    expect(disc.innerHTML).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });

  it("leads to the track on Bandcamp, in a new tab, where there is no player", () => {
    const label = "Listen to Tonight’s a drum on Bandcamp (opens in a new tab)";
    const host = render({ player: undefined, cover: undefined }, label);
    expect(host.querySelector("button")).toBeNull();
    const link = host.querySelector<HTMLAnchorElement>("a.pg-track-play")!;
    expect(link.getAttribute("href")).toBe(URL_);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(link.hasAttribute("aria-label")).toBe(false);
    expect(nameOf(link)).toBe(`${label} Birdie Jung Plays from Bandcamp`);
    act(() => link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
    expect(host.querySelector("iframe")).toBeNull();
  });
});
