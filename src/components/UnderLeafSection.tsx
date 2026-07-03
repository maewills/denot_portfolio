"use client";

import React, { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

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
        backgroundColor: "#D7C090",
        paddingTop: "3rem",
        paddingBottom: "5rem",
        position: "relative",
        zIndex: 20,
      }}
    >
      <div ref={contentRef} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2.5rem" }}>

        {/* Contact links row */}
        <div style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.5rem 1rem",
          width: "100%",
        }}>
          {[
            { label: "hello@denot.app", href: "mailto:hello@denot.app" },
            { label: "GitHub",          href: "https://github.com/guttermoon", external: true },
            { label: "LinkedIn",        href: "https://www.linkedin.com/in/maewills/", external: true },
            { label: "Read.cv",         href: "https://glossy-time-21a.notion.site/Megan-Williams-2506f6ccb2c1800e9ce7dc774f87a33b?source=copy_link", external: true, nofollow: true },
            // Merge Mae game link — pending sign-off before going live:
            // { label: "Play the CV ✦",   href: "/merge" },
          ].map((link, i, arr) => (
            <React.Fragment key={link.label}>
              <a
                href={link.href}
                {...(link.external ? { target: "_blank", rel: `noopener noreferrer${link.nofollow ? " nofollow" : ""}` } : {})}
                style={{
                  color: "var(--color-ink)",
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
                <span style={{ color: "var(--color-rule)", fontSize: "0.75rem", userSelect: "none" }}>·</span>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* MW sigil */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ width: 40, height: 1, background: "linear-gradient(90deg, transparent, var(--color-pumpkin))" }} />
          <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "var(--color-ink)", opacity: 0.5, display: "inline-block" }} />
          <span style={{ fontFamily: "Georgia, serif", fontStyle: "italic", letterSpacing: "0.12em", color: "var(--color-ink)", fontSize: "1rem" }}>
            MW
          </span>
          <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "var(--color-ink)", opacity: 0.5, display: "inline-block" }} />
          <div style={{ width: 40, height: 1, background: "linear-gradient(90deg, var(--color-pumpkin), transparent)" }} />
        </div>

        {/* Tech stack + copyright */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem" }}>
          <p style={{ color: "var(--color-ash)", fontSize: "0.8rem", textAlign: "center", margin: 0 }}>
            Built with Next.js · React · GSAP · Tailwind · TypeScript
          </p>
          <p style={{ color: "var(--color-ash)", fontSize: "0.8rem", textAlign: "center", margin: 0 }}>
            © 2026 Megan Williams. Made with intention.
          </p>
        </div>

      </div>
    </section>
  );
}
