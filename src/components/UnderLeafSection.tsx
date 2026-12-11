"use client";

import React, { useRef, type CSSProperties } from "react";
import Link from "next/link";
import { dropRipple } from "@/lib/motion/ripple";
import { useScrollEntrance, type Rise } from "@/lib/motion/use-scroll-entrance";
import { useSeen } from "@/lib/motion/use-seen";
import { CookieSettingsButton } from "@/components/consent/CookieSettingsButton";
import { Handwritten } from "@/components/ornaments/Handwritten";
import { SocialIcon } from "@/components/SocialIcon";
import { makeT, type SlotKey, type Words } from "@/lib/copy/words";
import { PERSON, PROFILES } from "@/lib/site/person";
import { prefersReducedMotion } from "@/lib/browser/reduced-motion";

type FooterLink = { slot: SlotKey; href: string };

/** The site's own pages, as words. The address to write to is the first of
 *  the marks below them. */
const PAGES: FooterLink[] = [
  { slot: "footer.links.about", href: "/about" },
  { slot: "footer.links.work", href: "/work" },
  { slot: "footer.links.cv", href: "/cv" },
  { slot: "footer.links.art", href: "/art" },
  { slot: "footer.links.fieldNotes", href: "/field-notes" },
  { slot: "footer.links.links", href: "/links" },
  { slot: "footer.links.support", href: "/sponsor" },
];

const RISE: Rise = { y: 30, duration: 1.2, ease: "power3.out" };

export function UnderLeafSection({ words }: { words: Words }) {
  const t = makeT(words);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const marksRef = useRef<HTMLUListElement>(null);

  useScrollEntrance(sectionRef, contentRef, RISE);
  // the marks pop in one after another as the footer is reached
  useSeen(marksRef, 0.6);

  /** A press drops a ring of ink in the mark, as on the link-in-bio page. */
  const onPress = (event: React.PointerEvent<HTMLUListElement>) => {
    const mark = (event.target as Element).closest<HTMLElement>(".footer-icon");
    if (!mark || event.button > 0 || prefersReducedMotion()) return;
    dropRipple(mark, event, "footer-ripple");
  };

  return (
    // The page's footer landmark (contentinfo): its links, her marks and the
    // small print. It stays a section, for the leaf pile above it.
    <section
      ref={sectionRef}
      role="contentinfo"
      className="footer-strip"
      data-entrance="desktop"
      style={{
        backgroundColor: "var(--strip)",
        paddingTop: "3rem",
        paddingBottom: "5rem",
        position: "relative",
        zIndex: 20,
      }}
    >
      <div ref={contentRef} data-enter="" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2.5rem" }}>

        {/* The site's pages, as words */}
        <nav aria-label={t("footer.nav")} data-track-location="footer" className="footer-links">
          {PAGES.map((link, i) => (
            <React.Fragment key={link.slot}>
              <a href={link.href} className="footer-link">
                {t(link.slot)}
              </a>
              {i < PAGES.length - 1 && <span className="orn-fleuron footer-mark" aria-hidden="true" />}
            </React.Fragment>
          ))}
        </nav>

        {/* Where to find her, as marks: her address first (a click is
            contact_clicked), then her profiles in their order
            (src/lib/site/person.ts). Each is named for a screen reader by its
            slot, and on hover or focus on a slip beneath it (data-tip). They
            move as the link-in-bio page's do: popped in one by one, pumpkin
            swelling from the middle, a lift and a tilt, ink where pressed. */}
        <ul ref={marksRef} className="footer-social" data-track-location="footer" onPointerDown={onPress}>
          <li data-tip={t("footer.links.email")} style={{ "--j": 0 } as CSSProperties}>
            <a href={`mailto:${PERSON.email}`} className="footer-icon" aria-label={t("footer.links.email")}>
              <SocialIcon name="mail" />
            </a>
          </li>
          {PROFILES.map((profile, j) => {
            const label = t(`profile.social.${profile.id}.label`);
            return (
              <li key={profile.id} data-tip={label} style={{ "--j": j + 1 } as CSSProperties}>
                <a href={profile.href} target="_blank" rel="me noopener" data-social={profile.id} className="footer-icon" aria-label={label}>
                  <SocialIcon name={profile.id} />
                </a>
              </li>
            );
          })}
        </ul>

        {/* The endpaper: MW signed in chalk, as if just written, and a swash beneath */}
        <div className="footer-sign" aria-hidden="true">
          <Handwritten text={t("footer.sigil")} className="hand footer-mw" />
          <span className="orn-flourish footer-swash" />
        </div>

        {/* Tech stack + copyright */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem" }}>
          <p style={{ color: "rgb(var(--k-242-228-196) / 0.65)", fontSize: "0.8rem", fontWeight: 500, textAlign: "center", margin: 0 }}>
            {t("footer.stack")}
          </p>
          <p style={{ color: "rgb(var(--k-242-228-196) / 0.65)", fontSize: "0.8rem", fontWeight: 500, textAlign: "center", margin: 0 }}>
            {t("footer.copyright")}
          </p>
          <p style={{ color: "rgb(var(--k-242-228-196) / 0.65)", fontSize: "0.75rem", fontWeight: 500, textAlign: "center", margin: 0, display: "flex", gap: "0.6rem", alignItems: "center" }}>
            <Link href="/privacy" style={{ color: "inherit" }}>{t("footer.legal.privacy")}</Link>
            <span className="orn-fleuron footer-mark" aria-hidden="true" />
            <Link href="/terms" style={{ color: "inherit" }}>{t("footer.legal.terms")}</Link>
            <span className="orn-fleuron footer-mark" aria-hidden="true" />
            <CookieSettingsButton style={{ textDecoration: "none" }}>{t("cookie.settings")}</CookieSettingsButton>
          </p>
        </div>

      </div>
    </section>
  );
}
