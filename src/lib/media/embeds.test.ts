// @vitest-environment node
/** Recognising a YouTube or Vimeo address for the click-to-load player (embeds.ts). */
import { describe, expect, it } from "vitest";

import { videoFor } from "./embeds";

const YT = "dQw4w9WgXcQ";
const youtube = {
  provider: "YouTube",
  id: YT,
  embedUrl: `https://www.youtube-nocookie.com/embed/${YT}?autoplay=1&rel=0`,
  watchUrl: `https://www.youtube.com/watch?v=${YT}`,
};
const vimeo = {
  provider: "Vimeo",
  id: "76979871",
  embedUrl: "https://player.vimeo.com/video/76979871?autoplay=1&dnt=1",
  watchUrl: "https://vimeo.com/76979871",
};

describe("videoFor", () => {
  it.each([
    `https://www.youtube.com/watch?v=${YT}`,
    `https://youtube.com/watch?v=${YT}&t=42s`,
    `https://m.youtube.com/watch?v=${YT}`,
    `https://youtu.be/${YT}`,
    `https://youtu.be/${YT}?si=abc`,
    `https://www.youtube.com/embed/${YT}`,
    `https://www.youtube.com/shorts/${YT}`,
    `https://www.youtube.com/live/${YT}`,
    `https://www.youtube-nocookie.com/embed/${YT}`,
  ])("plays %s from YouTube's no-cookie player", (url) => {
    expect(videoFor(url)).toEqual(youtube);
  });

  it.each(["https://vimeo.com/76979871", "https://vimeo.com/channels/staffpicks/76979871", "https://player.vimeo.com/video/76979871?h=abc"])(
    "plays %s from Vimeo, not tracked",
    (url) => {
      expect(videoFor(url)).toEqual(vimeo);
    },
  );

  it.each([
    undefined,
    "",
    "not a url",
    "https://example.com/watch?v=dQw4w9WgXcQ",
    // a host that only ends like YouTube's
    `https://notyoutube.com/watch?v=${YT}`,
    `https://youtube.com.evil.example/watch?v=${YT}`,
    // an id that could break out of the player's address
    "https://www.youtube.com/watch?v=abc\"><script>",
    "https://www.youtube.com/watch?v=ab",
    "https://youtu.be/",
    "https://www.youtube.com/channel/UC123",
    "https://vimeo.com/about",
    "https://vimeo.com/1234",
    "javascript:alert(1)",
  ])("has no player for %j", (url) => {
    expect(videoFor(url)).toBeUndefined();
  });
});
