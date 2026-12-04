"use client";

import { useEffect, useRef, useState } from "react";

import { SocialIcon } from "@/components/SocialIcon";
import { EVENTS, track } from "@/lib/analytics";

/**
 * Ko-fi's own panel for giving, on the Sponsor page, loaded only when asked
 * for: until the button is pressed the visitor's browser has contacted
 * nobody but this site (src/lib/field-notes/media.ts). Pressing it counts as
 * support_clicked (method `kofi-panel`) and puts the panel in the button's
 * place, with the keyboard's focus on it.
 */
export function KofiPanel({ src, labels }: { src: string; labels: { open: string; note: string; title: string } }) {
  const [open, setOpen] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (open) frame.current?.focus();
  }, [open]);

  return (
    <div className="pg-kofi" data-kofi-panel="">
      {open ? (
        <iframe
          ref={frame}
          src={src}
          title={labels.title}
          className="pg-kofi-frame"
          height={712}
          allow="payment"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <>
          <button
            type="button"
            className="btn btn-secondary pg-kofi-open"
            onClick={(event) => {
              // where, as the site's links say it (data-track-location)
              const where = event.currentTarget.closest("[data-track-location]")?.getAttribute("data-track-location");
              track(EVENTS.supportClicked, { method: "kofi-panel", location: where ?? window.location.pathname });
              setOpen(true);
            }}
          >
            <SocialIcon name="kofi" />
            <span>{labels.open}</span>
          </button>
          <p className="pg-kofi-note">{labels.note}</p>
        </>
      )}
    </div>
  );
}
