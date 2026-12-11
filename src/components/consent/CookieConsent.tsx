"use client";

import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import Link from "next/link";
import { makeT, type Words } from "@/lib/copy/words";
import { CONSENT_CLOSED_EVENT, OPEN_CONSENT_EVENT, readConsent, setAnalyticsConsent, type ConsentState } from "@/lib/analytics";

/**
 * Cookie banner. Shows once for undecided visitors; "Cookie settings" links
 * reopen it so the choice can be changed or withdrawn at any time.
 */
export function CookieConsent({ words }: { words: Words }) {
  const t = makeT(words);
  // null = hidden; otherwise the consent state when the banner was opened.
  const [openedWith, setOpenedWith] = useState<ConsentState | null>(null);
  const [isReopen, setIsReopen] = useState(false);
  // Each opening slides the banner in afresh, even one asked for as it slides out.
  const [openings, setOpenings] = useState(0);
  const consentRef = useRef<HTMLDivElement>(null);
  // The slide out under way, so a reopening (or leaving the page) stops it
  // before it hides the banner.
  const exitRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    // Undecided visitors get the banner after a short pause.
    const timer =
      readConsent() === "unset"
        ? window.setTimeout(() => setOpenedWith((current) => current ?? "unset"), 1000)
        : undefined;

    const reopen = () => {
      window.clearTimeout(timer);
      exitRef.current?.kill();
      exitRef.current = null;
      setIsReopen(true);
      setOpenedWith(readConsent());
      setOpenings((n) => n + 1);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
      exitRef.current?.kill();
    };
  }, []);

  // Layout effect so the hidden start state is applied before first paint.
  useLayoutEffect(() => {
    if (openedWith === null || !consentRef.current) return;
    const tween = gsap.fromTo(
      consentRef.current,
      { y: 100, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" }
    );
    return () => {
      tween.kill();
    };
  }, [openedWith, openings]);

  const choose = (granted: boolean) => {
    setAnalyticsConsent(granted);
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

  if (openedWith === null) return null;

  return (
    <div
      ref={consentRef}
      role="region"
      aria-label={t("cookie.region.label")}
      data-testid="cookie-consent"
      className="pocket cookie-pocket"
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
          <button type="button" onClick={() => choose(true)} className="btn btn-primary">
            {t("cookie.accept")}
          </button>
          <button type="button" onClick={() => choose(false)} className="btn btn-secondary">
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
