"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import { PERSON, PROFILES } from "@/lib/site/person";

type FooterLink = { label: string; href: string; external?: boolean; social?: string };

export function UnderLeafSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch) return;

    const ctx = gsap.context(() => {
      gsap.from(contentRef.current, {
        opacity: 0,
        y: 30,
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
      style={{
        backgroundColor: "#4A3B32",
        paddingTop: "3rem",
        paddingBottom: "5rem",
        position: "relative",
        zIndex: 20,
      }}
    >
      <div ref={contentRef} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2.5rem" }}>

        {/* Contact links row */}
        <div data-track-location="footer" style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.5rem 1rem",
          width: "100%",
        }}>
          {([
            { label: "hello@denot.app", href: "mailto:hello@denot.app" },
            { label: "About",           href: "/about" },
            { label: "Work",            href: "/work" },
            { label: "CV",              href: "/cv" },
            { label: "Art",             href: "/art" },
            { label: "Field Notes",     href: "/field-notes" },
            { label: "Links",           href: "/links" },
            ...PROFILES.filter((profile) => profile.primary || profile.id === "github").map((profile) => ({
              label: profile.label,
              href: profile.href,
              external: true,
              social: profile.id,
            })),
            // Merge Mae game link — pending sign-off before going live:
            // { label: "Play the CV ✦",   href: "/merge" },
          ] as FooterLink[]).map((link, i, arr) => (
            <React.Fragment key={link.label}>
              <a
                href={link.href}
                {...(link.external ? { target: "_blank", rel: link.social ? "me noopener" : "noopener noreferrer" } : {})}
                {...(link.social ? { "data-social": link.social } : {})}
                style={{
                  color: "#F2E4C4",
                  textDecoration: "none",
                  fontSize: "0.875rem",
                  letterSpacing: "0.02em",
                  transition: "opacity 0.2s",
                }}
                onMouseEnter={e => (e.currentTarget.style.opacity = "0.6")}
                onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
              >
                {link.label}
              </a>
              {i < arr.length - 1 && (
                <span style={{ color: "rgba(242,228,196,0.4)", fontSize: "0.75rem", userSelect: "none" }}>·</span>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* MW sigil */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ width: 40, height: 1, background: "linear-gradient(90deg, transparent, var(--color-pumpkin))" }} />
          <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#F2E4C4", opacity: 0.6, display: "inline-block" }} />
          <span style={{ fontFamily: "Georgia, serif", fontStyle: "italic", letterSpacing: "0.12em", color: "#F2E4C4", fontSize: "1rem" }}>
            MW
          </span>
          <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#F2E4C4", opacity: 0.6, display: "inline-block" }} />
          <div style={{ width: 40, height: 1, background: "linear-gradient(90deg, var(--color-pumpkin), transparent)" }} />
        </div>

        {/* Tech stack + copyright */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem" }}>
          <p style={{ color: "rgba(242,228,196,0.65)", fontSize: "0.8rem", textAlign: "center", margin: 0 }}>
            Built with Next.js · React · GSAP · Tailwind · TypeScript
          </p>
          <p style={{ color: "rgba(242,228,196,0.65)", fontSize: "0.8rem", textAlign: "center", margin: 0 }}>
            © 2026 {PERSON.name}. Made with intention.
          </p>
          <p style={{ color: "rgba(242,228,196,0.65)", fontSize: "0.75rem", textAlign: "center", margin: 0, display: "flex", gap: "0.6rem", alignItems: "center" }}>
            <Link href="/privacy" style={{ color: "inherit" }}>Privacy</Link>
            <span aria-hidden="true">·</span>
            <Link href="/terms" style={{ color: "inherit" }}>Terms</Link>
            <span aria-hidden="true">·</span>
            <CookieSettingsButton style={{ textDecoration: "none" }} />
          </p>
        </div>

      </div>
    </section>
  );
}
