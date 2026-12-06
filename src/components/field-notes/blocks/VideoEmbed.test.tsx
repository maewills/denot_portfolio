/**
 * A YouTube or Vimeo video in a note (src/components/field-notes/blocks/VideoEmbed.tsx):
 * nothing loads from the video's site until the button is pressed; then its
 * player, in the frame. The link under it opens the video on its own site.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { VideoEmbed } from "./VideoEmbed";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const EMBED = "https://www.youtube-nocookie.com/embed/abc123?autoplay=1";
const WATCH = "https://www.youtube.com/watch?v=abc123";
const LABELS = { play: "Play video", note: "Plays from YouTube.", watch: "Watch on YouTube" };

let root: Root | null = null;

function render(watchUrl = WATCH) {
  const host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() => root!.render(<VideoEmbed embedUrl={EMBED} watchUrl={watchUrl} title="A small spell" labels={LABELS} />));
  return host;
}

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
});

describe("VideoEmbed", () => {
  it("shows the site's own play button, and nothing of the player, until pressed", () => {
    const host = render();
    const button = host.querySelector("button.n-video-play")!;
    expect(button.getAttribute("type")).toBe("button");
    expect(button.querySelector(".n-video-label")!.textContent).toBe("Play video");
    expect(button.querySelector(".n-video-note")!.textContent).toBe("Plays from YouTube.");
    expect(button.querySelector(".n-video-mark")!.getAttribute("aria-hidden")).toBe("true");
    expect(host.querySelector("iframe")).toBeNull();
    expect(host.innerHTML).not.toContain("youtube-nocookie");
  });

  it("loads the player in the frame once pressed, the button gone", () => {
    const host = render();
    act(() => (host.querySelector("button") as HTMLButtonElement).click());
    expect(host.querySelector("button")).toBeNull();
    const player = host.querySelector(".n-video-frame iframe")!;
    expect(player.getAttribute("src")).toBe(EMBED);
    expect(player.getAttribute("title")).toBe("A small spell");
    expect(player.getAttribute("allow")).toBe("autoplay; encrypted-media; picture-in-picture; fullscreen");
    expect(player.getAttribute("referrerpolicy")).toBe("strict-origin-when-cross-origin");
  });

  it("links to the video on its own site in a new tab, before and after it plays", () => {
    const host = render();
    const watch = () => host.querySelector("a.n-video-watch")!;
    expect(watch().getAttribute("href")).toBe(WATCH);
    expect(watch().textContent).toBe("Watch on YouTube");
    expect(watch().getAttribute("target")).toBe("_blank");
    expect(watch().getAttribute("rel")).toBe("noopener noreferrer");
    act(() => (host.querySelector("button") as HTMLButtonElement).click());
    expect(watch().getAttribute("href")).toBe(WATCH);
  });

  it("keeps a watch link to this site in the same tab", () => {
    const watch = render("/work").querySelector("a.n-video-watch")!;
    expect(watch.hasAttribute("target")).toBe(false);
  });
});
