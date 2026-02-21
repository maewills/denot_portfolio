"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import { FallingLeaves } from "./FallingLeaves";
import { WalkingSprite } from "./WalkingSprite";

const WITCH_FRAMES = [
  "/witch%201.png",
  "/witch%202.png",
  "/witch%203.png",
];

export function Contact() {
  const sectionRef  = useRef<HTMLElement>(null);
  const contentRef  = useRef<HTMLDivElement>(null);
  const ghostRef    = useRef<HTMLDivElement>(null);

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

      gsap.from(ghostRef.current, {
        opacity: 0,
        scale: 0.8,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: { trigger: ghostRef.current, start: "top 82%", once: true },
      });

      gsap.to(ghostRef.current, {
        y: -30,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 1.5,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="w-full relative overflow-hidden"
      style={{
        background: "linear-gradient(180deg, var(--color-midnight) 0%, #0d0820 60%, #1a0f2a 100%)",
        borderTop: "4px solid rgba(212,184,96,0.25)",
        paddingTop: "6rem",
        paddingBottom: "9rem",
      }}
    >
      {/* Falling leaves + bats */}
      <FallingLeaves count={14} includeBats={true} />

      {/* Atmospheric radial glows */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse at 15% 80%, rgba(196,82,10,0.08) 0%, transparent 45%), " +
            "radial-gradient(ellipse at 85% 20%, rgba(212,184,96,0.07) 0%, transparent 40%)",
        }}
      />

      <div className="relative max-w-6xl mx-auto px-6 lg:px-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">

          {/* Left — content */}
          <div ref={contentRef} className="lg:col-span-7 space-y-8">

            {/* Chapter label */}
            <p
              className="contact-reveal tracking-widest uppercase"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.62rem",
                color: "rgba(212,184,96,0.7)",
                letterSpacing: "0.26em",
              }}
            >
              ✦ Chapter IV ✦
            </p>

            {/* Headline */}
            <div className="contact-reveal">
              <h2
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "clamp(2.8rem, 6vw, 4.8rem)",
                  color: "var(--color-paper)",
                  letterSpacing: "-0.025em",
                  lineHeight: 1,
                  marginBottom: "1rem",
                }}
              >
                Let&apos;s make
                <br />
                <em style={{ fontStyle: "italic", color: "var(--color-pumpkin-glow)" }}>
                  something still.
                </em>
              </h2>
              <p
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.92rem",
                  color: "rgba(242,228,196,0.6)",
                  lineHeight: 1.8,
                  maxWidth: "440px",
                }}
              >
                I take on a small number of focused projects each year. If
                you&apos;re working on something that demands care, I&apos;d
                like to hear about it.
              </p>
            </div>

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
                    color: "var(--color-paper)",
                  }}
                >
                  Available for new projects
                </p>
                <p
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: "0.75rem",
                    color: "rgba(242,228,196,0.5)",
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
                  color: "var(--color-ink)",
                  backgroundColor: "var(--color-paper)",
                  border: "2px solid var(--color-paper)",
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
                  el.style.backgroundColor = "var(--color-paper)";
                  el.style.borderColor = "var(--color-paper)";
                  el.style.color = "var(--color-ink)";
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
                      color: "rgba(242,228,196,0.45)",
                      textDecoration: "none",
                      transition: "color 0.2s",
                    }}
                    onMouseEnter={(e) =>
                      ((e.currentTarget as HTMLElement).style.color = "rgba(212,184,96,0.85)")
                    }
                    onMouseLeave={(e) =>
                      ((e.currentTarget as HTMLElement).style.color = "rgba(242,228,196,0.45)")
                    }
                  >
                    {link.label} ↗
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Right — Ghost illustration floating */}
          <div
            className="lg:col-span-5 flex items-center justify-center"
            aria-hidden="true"
          >
            <div
              ref={ghostRef}
              className="illus-float-slow relative"
              style={{ width: "200px" }}
            >
              {/* Moon glow */}
              <div
                style={{
                  position: "absolute",
                  inset: "-30px",
                  background:
                    "radial-gradient(circle at 50% 50%, rgba(212,184,96,0.12) 0%, transparent 65%)",
                  zIndex: 0,
                }}
              />
              <Image
                src="/ghost%201.png"
                alt="A friendly ghost"
                width={200}
                height={200}
                unoptimized
                style={{
                  display: "block",
                  position: "relative",
                  zIndex: 1,
                  filter: "drop-shadow(0 0 20px rgba(212,184,96,0.25))",
                }}
              />
            </div>
          </div>
        </div>

        {/* Bottom rune ornament */}
        <div
          className="text-center mt-16"
          style={{
            borderTop: "1px solid rgba(212,184,96,0.12)",
            paddingTop: "2rem",
          }}
        >
          <p
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.2rem",
              color: "rgba(212,184,96,0.25)",
              letterSpacing: "0.3em",
            }}
            aria-hidden="true"
          >
            ✦ · · · ✦
          </p>
        </div>
      </div>

      {/* Witch flies across */}
      <WalkingSprite
        frames={WITCH_FRAMES}
        bottom="60px"
        direction="rtl"
        duration={18}
        delay={0}
        width={120}
        height={110}
        scale={1}
      />
    </section>
  );
}
