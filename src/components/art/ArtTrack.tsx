"use client";

import { useEffect, useRef, useState } from "react";

import type { FramedTrack } from "@/lib/content/bandcamp-tracks";
import { pictureProps } from "@/lib/media/display-widths";

/**
 * A track hung in a frame of its own on the Art page, as a film is
 * (ArtVideo.tsx): its cover, with a play mark, and under it whose it is,
 * until it is pressed; then Bandcamp's own player in its place, the same
 * size, so nothing on the page moves. Bandcamp's player starts on its own
 * play button: a browser lets no sound start from a frame the visitor has
 * not pressed.
 *
 * Until then the visitor's browser has contacted nobody: the cover comes
 * through this site (src/lib/content/bandcamp-tracks.ts). A track whose
 * cover Bandcamp has not said shows a drawn record on the frame's paper.
 * A track whose player Bandcamp could not be asked for (it could not be
 * reached) is a link to it on Bandcamp instead, in a new tab.
 *
 * The button's name is what it does (`art.track.play`, unseen) and then the
 * words on it, whose it is and where it plays from, so a voice command for
 * what is on the screen finds it (WCAG 2.5.3); the player, once there,
 * takes the keyboard.
 */
export function ArtTrack({
  track,
  artist,
  from,
  label,
  sizes,
}: {
  track: FramedTrack;
  /** whose it is: the chapter's title, under the cover */
  artist: string;
  /** where it plays from, under that (`art.track.from`) */
  from: string;
  /** what the play button does, or the link where there is no player: the
   *  start of its name, for a screen reader, before the words on it */
  label: string;
  sizes: string;
}) {
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (playing) player.current?.focus();
  }, [playing]);

  const face = (
    <>
      <span className="sr-only">{label}</span>
      <span className="pg-track-cover">
        {track.cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- through the media route, at the width it is shown
          <img {...pictureProps(track.cover, sizes)} alt="" width={700} height={700} />
        ) : (
          <TrackDisc />
        )}
        <span className="pg-video-mark" aria-hidden="true" />
      </span>
      <span className="pg-track-band">
        <span className="pg-track-artist">{artist}</span>
        <span className="pg-track-from">{from}</span>
      </span>
    </>
  );

  return (
    <div className="pg-track" data-playing={playing ? "" : undefined}>
      {playing && track.player ? (
        <iframe
          ref={player}
          src={track.player}
          title={track.caption}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : track.player ? (
        <button type="button" className="pg-video-play pg-track-play" onClick={() => setPlaying(true)}>
          {face}
        </button>
      ) : (
        <a className="pg-video-play pg-track-play" href={track.url} target="_blank" rel="noopener">
          {face}
        </a>
      )}
    </div>
  );
}

/** A record, drawn in the site's ink-and-paper line: the cover of a track whose own Bandcamp has not said. */
function TrackDisc() {
  return (
    <svg className="pg-track-disc" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <circle cx="100" cy="100" r="78" fill="none" stroke="var(--k-2c1d0a)" strokeWidth="2" />
      {[66, 56, 46, 36].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="var(--k-c8a868)" strokeWidth="1" />
      ))}
      <path d="M146 48 A66 66 0 0 1 164 84" fill="none" stroke="var(--k-c4520a)" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
      <circle cx="100" cy="100" r="22" fill="var(--k-c4520a)" opacity="0.8" />
      <circle cx="100" cy="100" r="3" fill="var(--k-2c1d0a)" />
    </svg>
  );
}
