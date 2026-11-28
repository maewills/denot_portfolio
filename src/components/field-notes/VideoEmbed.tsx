"use client";

import { useState } from "react";

import { outsideLink } from "@/lib/notion/href";

/**
 * A YouTube or Vimeo video that loads nothing until it is asked to.
 *
 * Until the button is pressed the reader's browser has contacted nobody: the
 * card is this site's own markup. Pressing it loads the player from
 * youtube-nocookie.com or player.vimeo.com (with Vimeo's do-not-track). The
 * link under it opens the video on its own site instead.
 * Ported from REPO THEM (github.com/guttermoon/repo-them-cms, components/notion/video-embed.tsx).
 */
export function VideoEmbed({
  embedUrl,
  watchUrl,
  title,
  labels,
}: {
  embedUrl: string;
  watchUrl: string;
  title: string;
  labels: { play: string; note: string; watch: string };
}) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="n-video">
      <div className="n-video-frame">
        {playing ? (
          <iframe
            src={embedUrl}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} className="n-video-play">
            <span aria-hidden="true" className="n-video-mark">
              ▶
            </span>
            <span className="n-video-label">{labels.play}</span>
            <span className="n-video-note">{labels.note}</span>
          </button>
        )}
      </div>
      <a href={watchUrl} {...outsideLink(watchUrl)} className="n-link n-video-watch">
        {labels.watch}
      </a>
    </div>
  );
}
