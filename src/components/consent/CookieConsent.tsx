"use client";

import { useState, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { gsap } from "@/lib/gsap";
import Link from "next/link";
import { makeT, type Words } from "@/lib/copy/words";
import { CONSENT_CLOSED_EVENT, OPEN_CONSENT_EVENT, readConsent, setAnalyticsConsent, type ConsentState } from "@/lib/analytics";
import { CHOICE, CONSENT_MARK } from "@/lib/analytics/consent";

/** The choice is read when script runs; a choice made here moves the banner by state. */
const subscribeNever = () => () => {};
const UNREAD = () => null;

/**
 * Cookie banner. Shows once for undecided visitors; "Cookie settings" links
 * reopen it so the choice can be changed or withdrawn at any time.
 *
 * The first visit's banner is in every page's HTML, hidden. The pre-paint
 * script marks a visitor who has not chosen on <html>
 * (src/lib/analytics/boot.ts), and CSS shows them the banner from the first
 * paint, sliding it in as the page first paints (globals.css, "The cookie
 * pop-up"): it never waits for this script, which on a slow phone made it,
 * the largest thing on the screen, the last to paint, six seconds in. Until
 * this script runs, the pre-paint script answers its two buttons, and CSS
 * slides it out. Once this runs it keeps the banner for an undecided visitor
 * and takes it away for anyone else, a choice made before it included
 * (readConsent() reads it). A reopening slides in by GSAP, and every slide
 * out this script makes does.
 */

export function CookieConsent({ words }: { words: Words }) {
  const t = makeT(words);
  // "first" = the first visit's banner as the server drew it, shown or not by
  // CSS until script reads the choice; null = hidden; otherwise the consent
  // state when the banner was opened.
  const [openedWith, setOpenedWith] = useState<ConsentState | "first" | null>("first");
  // The visitor's choice: null on the server and while hydrating, so the
  // banner is drawn as the server drew it; the stored one after.
  const consent = useSyncExternalStore(subscribeNever, readConsent, UNREAD);
  // The first visit's banner, slid in by CSS, until a reopening takes it over.
  const [first, setFirst] = useState(true);
  const [isReopen, setIsReopen] = useState(false);
  // Each opening slides the banner in afresh, even one asked for as it slides out.
  const [openings, setOpenings] = useState(0);
  const consentRef = useRef<HTMLDivElement>(null);
  // The slide out under way, so a reopening (or leaving the page) stops it
  // before it hides the banner.
  const exitRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    const reopen = () => {
      exitRef.current?.kill();
      exitRef.current = null;
      // script's from here: CSS's slide in, if still under way, gives way to GSAP's
      setFirst(false);
      setIsReopen(true);
      setOpenedWith(readConsent());
      setOpenings((n) => n + 1);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => {
      window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
      exitRef.current?.kill();
    };
  }, []);

  // A reopening slides in by GSAP. Layout effect so the hidden start state is
  // applied before first paint. The first visit's banner is CSS's.
  useLayoutEffect(() => {
    if (first || openedWith === null || !consentRef.current) return;
    const tween = gsap.fromTo(
      consentRef.current,
      { y: 100, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" }
    );
    return () => {
      tween.kill();
    };
  }, [first, openedWith, openings]);

  const choose = (granted: boolean) => {
    setAnalyticsConsent(granted);
    // Chosen: undecided no longer, and CSS's slide in, if still under way, gives way to the slide out.
    document.documentElement.removeAttribute(CONSENT_MARK.attribute);
    // Script's from here, so the banner stays as it slides out though the choice is made.
    setOpenedWith((current) => (current === "first" ? "unset" : current));
    // The season bookmark waits for this before it unrolls (SeasonPrompt.tsx).
    window.dispatchEvent(new Event(CONSENT_CLOSED_EVENT));
    if (!consentRef.current) {
      setOpenedWith(null);
      return;
    }
    exitRef.current?.kill();
    exitRef.current = gsap.to(consentRef.current, {
      y: 100,
      opacity: 0,
      duration: 0.6,
      ease: "power3.in",
      onComplete: () => {
        exitRef.current = null;
        setOpenedWith(null);
      },
    });
  };

  // The first visit's banner goes for a visitor who has chosen.
  if (openedWith === null || (openedWith === "first" && consent !== null && consent !== "unset")) return null;

  return (
    <div
      ref={consentRef}
      role="region"
      aria-label={t("cookie.region.label")}
      data-testid="cookie-consent"
      className="pocket cookie-pocket"
      // shown by CSS: the first visit's banner while <html> says undecided, and
      // any banner script has opened or, once it has read the choice, kept
      data-first={first ? "" : undefined}
      data-open={openedWith !== "first" || consent === "unset" ? "" : undefined}
    >
      {/* A slip in a pocket, like the footer's: the heading is the slip's
          header row and the two choices are the site's two buttons, equal in reach. */}
      <div className="slip">
        <h2 className="slip-head" style={{ margin: 0 }}>{t("cookie.title")}</h2>
        <p className="cookie-body">
          {t("cookie.body")}{" "}
          {isReopen && (
            <>
              {t("cookie.status")}{" "}
              <strong>{openedWith === "granted" ? t("cookie.status.on") : t("cookie.status.off")}</strong>.{" "}
            </>
          )}
          <Link href="/privacy" className="pencil-underline">
            {t("cookie.learnMore")}
          </Link>
        </p>
        <div className="cookie-actions">
          {/* each names its choice for the pre-paint script, which answers them until this has the banner */}
          <button type="button" onClick={() => choose(true)} className="btn btn-primary" data-consent-choice={CHOICE.granted}>
            {t("cookie.accept")}
          </button>
          <button type="button" onClick={() => choose(false)} className="btn btn-secondary" data-consent-choice={CHOICE.denied}>
            {t("cookie.essential")}
          </button>
        </div>
      </div>
      <div className="pocket-front">
        <div className="pocket-label">
          <p>{isReopen ? t("cookie.settings") : t("cookie.pocket.label")}</p>
        </div>
      </div>
    </div>
  );
}
