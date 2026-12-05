"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * A film hung in a frame on the Art page, as a picture is: the film's still,
 * with a play mark, until it is pressed; then YouTube's own player
 * (youtube-nocookie.com) or Vimeo's (with do-not-track) in its place, playing.
 *
 * Until then the visitor's browser has contacted nobody: the still is this
 * site's own file (src/lib/site/art.ts, ArtVideo.poster). A film set in
 * Notion has no still here, so it waits on the frame's paper.
 *
 * Its play button's name says where it plays from (`art.video.play`); the
 * player, once there, takes the keyboard.
 */
export function ArtVideo({
  embedUrl,
  title,
  label,
  poster,
  sizes,
}: {
  embedUrl: string;
  /** the film's name: the player's title */
  title: string;
  /** the play button's name */
  label: string;
  poster?: { src: string; width: number; height: number };
  sizes: string;
}) {
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (playing) player.current?.focus();
  }, [playing]);
  return (
    <div className="pg-video" data-playing={playing ? "" : undefined}>
      {playing ? (
        <iframe
          ref={player}
          src={embedUrl}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" className="pg-video-play" onClick={() => setPlaying(true)} aria-label={label}>
          {poster ? <Image src={poster.src} alt="" width={poster.width} height={poster.height} sizes={sizes} /> : null}
          <span className="pg-video-mark" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
