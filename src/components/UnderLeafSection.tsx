"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { entrancePlays } from "@/lib/motion/entrance";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import { Handwritten } from "@/components/ornaments/Handwritten";
import { SocialIcon, type IconName } from "@/components/SocialIcon";
import { makeT, type SlotKey, type Words } from "@/lib/copy/words";
import { PERSON, PROFILES } from "@/lib/site/person";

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
  // Merge Mae game link, pending sign-off before going live:
  // { slot: "footer.links.merge", href: "/merge" },
];

export function UnderLeafSection({ words }: { words: Words }) {
  const t = makeT(words);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Not on touch screens, nor with reduced motion. Where it plays, the
    // words wait unseen from the first paint (globals.css, "Entrances").
    if (!entrancePlays("desktop", sectionRef.current)) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(contentRef.current, { opacity: 0, y: 30 }, {
        opacity: 1,
        y: 0,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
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
            (src/lib/site/person.ts). Each is named for a screen reader, and
            on hover, by its slot. */}
        <ul className="footer-social" data-track-location="footer">
          <li>
            <a
              href={`mailto:${PERSON.email}`}
              className="footer-icon"
              aria-label={t("footer.links.email")}
              title={t("footer.links.email")}
            >
              <SocialIcon name="mail" />
            </a>
          </li>
          {PROFILES.map((profile) => (
            <li key={profile.id}>
              <a
                href={profile.href}
                target="_blank"
                rel="me noopener"
                data-social={profile.id}
                className="footer-icon"
                aria-label={t(`profile.social.${profile.id}.label` as SlotKey)}
                title={t(`profile.social.${profile.id}.label` as SlotKey)}
              >
                <SocialIcon name={profile.id as IconName} />
              </a>
            </li>
          ))}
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
