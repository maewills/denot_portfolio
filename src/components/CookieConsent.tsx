"use client";

import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import Link from "next/link";
import { makeT, type Words } from "@/lib/copy/words";
import {
  OPEN_CONSENT_EVENT,
  readConsent,
  setAnalyticsConsent,
  type ConsentState,
} from "@/lib/analytics";
import { CONSENT_CLOSED_EVENT } from "@/lib/analytics/consent";

/**
 * Cookie banner. Shows once for undecided visitors; "Cookie settings" links
 * reopen it so the choice can be changed or withdrawn at any time.
 */
export function CookieConsent({ words }: { words: Words }) {
  const t = makeT(words);
  // null = hidden; otherwise the consent state when the banner was opened.
  const [openedWith, setOpenedWith] = useState<ConsentState | null>(null);
  const [isReopen, setIsReopen] = useState(false);
  const consentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Undecided visitors get the banner after a short pause.
    const timer =
      readConsent() === "unset"
        ? window.setTimeout(() => setOpenedWith((current) => current ?? "unset"), 1000)
        : undefined;

    const reopen = () => {
      window.clearTimeout(timer);
      setIsReopen(true);
      setOpenedWith(readConsent());
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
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
  }, [openedWith]);

  const choose = (granted: boolean) => {
    setAnalyticsConsent(granted);
    // The season bookmark waits for this before it unrolls (SeasonPrompt.tsx).
    window.dispatchEvent(new Event(CONSENT_CLOSED_EVENT));
    if (!consentRef.current) {
      setOpenedWith(null);
      return;
    }
    gsap.to(consentRef.current, {
      y: 100,
      opacity: 0,
      duration: 0.6,
      ease: "power3.in",
      onComplete: () => setOpenedWith(null),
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
        <h3 className="slip-head" style={{ margin: 0 }}>{t("cookie.title")}</h3>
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
