"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";

export function Contact() {
  const sectionRef  = useRef<HTMLElement>(null);
  const contentRef  = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const children = contentRef.current?.querySelectorAll(".contact-reveal");
      if (children) {
        gsap.from(Array.from(children), {
          opacity: 0,
          y: 30,
          stagger: 0.14,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: contentRef.current,
            start: "top 80%",
            once: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [contentRef]);

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="w-full relative overflow-hidden"
      style={{
        background: "var(--color-paper)",
        borderTop: "1px solid var(--color-rule)",
        paddingTop: "0",
        paddingBottom: "0",
      }}
    >

      <div className="relative max-w-6xl mx-auto px-6 lg:px-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">

          {/* Left — content */}
          <div ref={contentRef} className="lg:col-span-7 space-y-8">

            {/* Availability — styled as a wax-sealed note */}
            <div
              className="contact-reveal relative flex items-center gap-4 p-5"
              style={{
                border: "1px solid rgba(196,82,10,0.4)",
                background: "rgba(196,82,10,0.06)",
                boxShadow: "inset 0 0 0 1px rgba(196,82,10,0.1), 0 0 20px rgba(196,82,10,0.05)",
              }}
            >
              <span
                className="illus-flicker flex-shrink-0 rounded-full"
                style={{
                  width: "10px",
                  height: "10px",
                  backgroundColor: "var(--color-pumpkin-glow)",
                  boxShadow: "0 0 8px rgba(240,120,32,0.6)",
                }}
              />
              <div>
                <p
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: "0.85rem",
                    fontWeight: 500,
                    color: "var(--color-ink)",
                  }}
                >
                  Available for new projects
                </p>
                <p
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: "0.75rem",
                    color: "var(--color-mist)",
                    marginTop: "0.2rem",
                  }}
                >
                  Taking limited engagements from Q3 2026 onward
                </p>
              </div>
            </div>

            {/* Email CTA — wax seal button */}
            <div className="contact-reveal flex items-center gap-6 flex-wrap">
              <a
                href="mailto:hello@eliasvann.com"
                className="group relative inline-flex items-center gap-3 px-8 py-4"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  color: "var(--color-paper)",
                  backgroundColor: "var(--color-ink)",
                  border: "2px solid var(--color-ink)",
                  transition: "background 0.25s, color 0.25s, border-color 0.25s",
                  textDecoration: "none",
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget;
                  el.style.backgroundColor = "var(--color-pumpkin)";
                  el.style.borderColor = "var(--color-pumpkin)";
                  el.style.color = "var(--color-paper)";
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget;
                  el.style.backgroundColor = "var(--color-ink)";
                  el.style.borderColor = "var(--color-ink)";
                  el.style.color = "var(--color-paper)";
                }}
              >
                <span
                  className="rounded-full flex-shrink-0"
                  style={{
                    width: "8px",
                    height: "8px",
                    backgroundColor: "var(--color-pumpkin)",
                  }}
                />
                hello@eliasvann.com
              </a>

              {/* Social links */}
              <div className="flex gap-6">
                {[
                  { label: "GitHub",   href: "https://github.com/eliasvann" },
                  { label: "LinkedIn", href: "https://linkedin.com/in/eliasvann" },
                  { label: "Read.cv",  href: "https://read.cv/eliasvann" },
                ].map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover-underline"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: "0.82rem",
                      color: "var(--color-ash)",
                      textDecoration: "none",
                      transition: "color 0.2s",
                    }}
                    onMouseEnter={(e) =>
                      ((e.currentTarget as HTMLElement).style.color = "var(--color-pumpkin)")
                    }
                    onMouseLeave={(e) =>
                      ((e.currentTarget as HTMLElement).style.color = "var(--color-ash)")
                    }
                  >
                    {link.label} ↗
                  </a>
                ))}
              </div>
            </div>
      </div>
        </div>
      </div>

    </section>
  );
}
