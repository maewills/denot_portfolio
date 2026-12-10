/**
 * A film in a frame on the Art page (src/components/art/ArtVideo.tsx): its still
 * and a play button until pressed, nothing from YouTube on the page before
 * then; then YouTube's privacy-enhanced player, playing, with the keyboard.
 */
import type { ImgHTMLAttributes } from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
}));

import { ArtVideo } from "./ArtVideo";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const EMBED = "https://www.youtube-nocookie.com/embed/UqOwXgdIz-o?autoplay=1&rel=0";
const POSTER = { src: "/art/serendipity-stream.jpg", width: 1280, height: 720 };
const LABEL = "Play Serendipity Stream (plays from YouTube)";

let root: Root | null = null;

function render(poster: typeof POSTER | null = POSTER) {
  const host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() => root!.render(<ArtVideo embedUrl={EMBED} title="Serendipity Stream" label={LABEL} poster={poster ?? undefined} sizes="92vw" />));
  return host;
}

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
});

describe("ArtVideo", () => {
  it("shows the film's still, kept on this site, and a play button named for the film and where it plays from", () => {
    const host = render();
    const button = host.querySelector("button")!;
    expect(button.getAttribute("aria-label")).toBe(LABEL);
    expect(button.getAttribute("type")).toBe("button");
    const still = button.querySelector("img")!;
    expect(still.getAttribute("src")).toBe(POSTER.src);
    // the button carries the name: the still says nothing more to a screen reader
    expect(still.getAttribute("alt")).toBe("");
    expect(button.querySelector(".pg-video-mark")?.getAttribute("aria-hidden")).toBe("true");
    // nothing of YouTube's is on the page yet: no player, no address outside this site
    expect(host.querySelector("iframe")).toBeNull();
    expect(host.innerHTML).not.toMatch(/https?:\/\/|youtube[-.]|ytimg/i);
  });

  it("plays YouTube's privacy-enhanced player in the frame once pressed, and hands it the keyboard", () => {
    const host = render();
    act(() => host.querySelector("button")!.click());
    const player = host.querySelector("iframe")!;
    expect(player.getAttribute("src")).toBe(EMBED);
    expect(player.getAttribute("title")).toBe("Serendipity Stream");
    expect(player.getAttribute("allow")).toContain("autoplay");
    expect(player.hasAttribute("allowfullscreen")).toBe(true);
    expect(player.getAttribute("referrerpolicy")).toBe("strict-origin-when-cross-origin");
    expect(host.querySelector("button")).toBeNull();
    expect(host.querySelector(".pg-video")!.hasAttribute("data-playing")).toBe(true);
    expect(document.activeElement).toBe(player);
  });

  it("waits on the frame's paper for a film it has no still of", () => {
    const host = render(null);
    expect(host.querySelector("button img")).toBeNull();
    expect(host.querySelector("button .pg-video-mark")).not.toBeNull();
  });
});
