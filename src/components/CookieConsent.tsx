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
      style={{
        position: 'fixed',
        bottom: '20px',
        left: '20px',
        right: '20px',
        maxWidth: '500px',
        margin: '0 auto',
        zIndex: 1000,
        background: '#ECDBA9',
        borderRadius: '8px',
        border: '2px solid rgba(139, 69, 19, 0.3)',
        boxShadow: '0 8px 32px rgba(26,15,2,0.2), inset 0 0 20px rgba(26,15,2,0.05)',
        padding: '24px',
        fontFamily: 'var(--font-serif)',
        opacity: 0,
      }}
    >
      {/* Paper texture overlay */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'repeating-linear-gradient(0deg, transparent, transparent 29px, rgba(26,15,2,0.04) 30px)',
        borderRadius: '6px',
        pointerEvents: 'none',
      }} />
      
      {/* Corner decorations */}
      <div style={{
        position: 'absolute',
        top: '12px',
        left: '12px',
        width: '16px',
        height: '16px',
        borderColor: 'rgba(139, 69, 19, 0.4)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderTopWidth: '2px',
        borderLeftWidth: '2px',
      }} />
      <div style={{
        position: 'absolute',
        top: '12px',
        right: '12px',
        width: '16px',
        height: '16px',
        borderColor: 'rgba(139, 69, 19, 0.4)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderTopWidth: '2px',
        borderRightWidth: '2px',
      }} />
      <div style={{
        position: 'absolute',
        bottom: '12px',
        left: '12px',
        width: '16px',
        height: '16px',
        borderColor: 'rgba(139, 69, 19, 0.4)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderBottomWidth: '2px',
        borderLeftWidth: '2px',
      }} />
      <div style={{
        position: 'absolute',
        bottom: '12px',
        right: '12px',
        width: '16px',
        height: '16px',
        borderColor: 'rgba(139, 69, 19, 0.4)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderBottomWidth: '2px',
        borderRightWidth: '2px',
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
          <span style={{ fontSize: '1.2rem', marginRight: '8px' }}>🍪</span>
          <h3 style={{
            margin: 0,
            fontSize: '1.1rem',
            color: '#2c1810',
            fontFamily: 'var(--font-display)',
            letterSpacing: '-0.02em',
            fontWeight: 'normal',
          }}>
            {t("cookie.title")}
          </h3>
        </div>

        {/* Content */}
        <p style={{
          margin: '0 0 20px 0',
          fontSize: '0.9rem',
          fontWeight: 500,
          lineHeight: 1.5,
          color: '#6b4423',
          fontFamily: 'var(--font-sans)',
        }}>
          {t("cookie.body")}{" "}
          {isReopen && (
            <>
              {t("cookie.status")}{" "}
              <strong>{openedWith === "granted" ? t("cookie.status.on") : t("cookie.status.off")}</strong>.{" "}
            </>
          )}
          <Link 
            href="/privacy"
            style={{
              color: '#8B4513',
              textDecoration: 'underline',
              fontWeight: '500',
            }}
          >
            {t("cookie.learnMore")}
          </Link>
        </p>

        {/* Buttons — side by side when there's room, stacked on narrow screens */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
        }}>
          <button
            type="button"
            onClick={() => choose(true)}
            className="btn btn-primary"
            style={{ flex: '1 1 180px' }}
          >
            {t("cookie.accept")}
          </button>

          <button
            type="button"
            onClick={() => choose(false)}
            className="btn btn-secondary"
            style={{ flex: '1 1 180px' }}
          >
            {t("cookie.essential")}
          </button>
        </div>
      </div>
    </div>
  );
}
