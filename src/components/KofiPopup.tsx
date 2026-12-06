"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";

import { SocialIcon } from "@/components/SocialIcon";
import { holdPage } from "@/lib/motion/page-hold";

interface KofiPopupProps {
  /** The Ko-fi page (https://ko-fi.com/<name>): where the button goes when
   *  the popup cannot open. */
  href: string;
  /** Ko-fi's own panel for giving, for that page (kofiPanelUrl). */
  panel: string;
  /** The words on the button, and the popup's name for it (support.way.kofi). */
  label: string;
  labels: {
    /** The panel's name for screen readers (support.ui.kofi.title). */
    title: string;
    /** The button that closes the popup (support.ui.kofi.close). */
    close: string;
  };
  className?: string;
}

/** A press meant for the browser itself: a new tab or window, a download. */
const forTheBrowser = (event: MouseEvent) => event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * The Ko-fi button on the Sponsor page. Pressed, it opens Ko-fi's own panel
 * for giving in a popup over the page, so a supporter gives without leaving.
 *
 * - It is a link to the Ko-fi page first: before the page's script has run,
 *   or pressed with a modifier key or the middle button, it opens Ko-fi in a
 *   new tab, as it always did.
 * - Nothing loads from Ko-fi until it is pressed (this site's browser
 *   contacts nobody else unasked: src/lib/media/media.ts). The panel
 *   then stays loaded, so closing the popup and opening it again keeps
 *   whatever was typed into it.
 * - A native modal dialog: the page behind holds still and out of reach
 *   (src/lib/motion/page-hold.ts). It opens with the keyboard's focus on Close, Tab
 *   going on into Ko-fi's form. Close, a press on the shade around it, a
 *   phone's Back, or Escape (outside Ko-fi's frame: keys pressed in there
 *   are Ko-fi's alone) closes it, and the focus goes back to the button.
 *
 * The press is counted as support_clicked (method `kofi`) by its
 * data-support, as every way to give is (src/lib/analytics).
 */
export function KofiPopup({ href, panel, label, labels, className }: KofiPopupProps) {
  const link = useRef<HTMLAnchorElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  /** Ko-fi's panel is asked for on the first press, and kept after. */
  const [asked, setAsked] = useState(false);
  const [open, setOpen] = useState(false);
  /** Ko-fi's panel has drawn itself: until then its frame stays out of sight. */
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = dialog.current;
    const button = link.current;
    if (!open || !el) return;
    if (!el.open) el.showModal();
    const release = holdPage(el);
    // On Close, not in Ko-fi's form: keys pressed in Ko-fi's frame are
    // Ko-fi's, so Escape could not close the popup from there. Tab is the
    // next step into the form.
    close.current?.focus();
    return () => {
      release();
      if (el.open) el.close();
      button?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <a
        ref={link}
        href={href}
        target="_blank"
        rel="noopener"
        data-support="kofi"
        className={className}
        aria-haspopup="dialog"
        onClick={(event) => {
          if (forTheBrowser(event)) return;
          event.preventDefault();
          setAsked(true);
          setOpen(true);
        }}
      >
        <SocialIcon name="kofi" />
        <span>{label}</span>
      </a>
      <dialog
        ref={dialog}
        className="pg-kofi-dialog"
        aria-label={labels.title}
        // Lenis smooths the page's wheel scrolling; nothing here is the page's
        data-lenis-prevent=""
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        <div className="pg-kofi-card">
          <div className="pg-kofi-bar">
            <p className="pg-kofi-name" aria-hidden="true">
              <SocialIcon name="kofi" />
              <span>{label}</span>
            </p>
            <button ref={close} type="button" className="pg-kofi-close" onClick={() => setOpen(false)}>
              <span>{labels.close}</span>
              <span className="pg-kofi-cross" aria-hidden="true" />
            </button>
          </div>
          {asked ? (
            <iframe
              src={panel}
              title={labels.title}
              className="pg-kofi-frame"
              data-ready={ready ? "" : undefined}
              allow="payment"
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => setReady(true)}
            />
          ) : null}
        </div>
      </dialog>
    </>
  );
}
