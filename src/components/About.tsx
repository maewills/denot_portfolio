"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const PRINCIPLES = [
  "Calm is a feature, not an absence of ambition.",
  "Restraint requires more courage than abundance.",
  "Every pixel is a decision — make it deliberately.",
  "Ship with intention, never with urgency.",
  "Good design disappears. Great design is never noticed.",
];


export function About() {
  const sectionRef    = useRef<HTMLElement>(null);
  const leftRef       = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      // Left column stagger
      const leftChildren = leftRef.current?.querySelectorAll(".about-reveal");
      if (leftChildren) {
        gsap.from(Array.from(leftChildren), {
          opacity: 0, y: 28, stagger: 0.12, duration: 0.85, ease: "power3.out",
          scrollTrigger: { trigger: leftRef.current, start: "top 82%", once: true },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="w-full relative overflow-hidden"
      style={{
        background: "linear-gradient(180deg, #f4e6c8 0%, #eed8a8 50%, #f2e0be 100%)",
        borderTop: "3px solid rgba(26,15,2,0.12)",
        paddingTop: "6rem",
        paddingBottom: "9rem",
      }}
    >
      {/* Paper texture lines */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 27px, rgba(26,15,2,0.03) 28px)",
        }}
      />

      <div className="relative max-w-6xl mx-auto px-6 lg:px-16">

        {/* Chapter header */}
        <div className="mb-14 about-reveal text-center lg:text-left">
          <p
            className="about-reveal tracking-widest uppercase mb-4"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "0.62rem",
              color: "var(--color-pumpkin)",
              letterSpacing: "0.26em",
            }}
          >
            ✦ Chapter III ✦
          </p>
          <h2
            className="about-reveal"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(3rem, 7vw, 5rem)",
              color: "var(--color-ink)",
              lineHeight: 1,
              letterSpacing: "-0.02em",
            }}
          >
            A brief account.
          </h2>
        </div>

        {/* Single column storybook layout */}
        <div ref={leftRef} className="max-w-4xl space-y-8">

            {/* Storybook intro paragraph with drop cap */}
            <div
              className="about-reveal storybook-prose"
              style={{
                position: "relative",
                padding: "2rem",
                border: "1px solid rgba(26,15,2,0.1)",
                background: "rgba(255,255,255,0.25)",
                boxShadow: "inset 0 0 0 3px rgba(26,15,2,0.03)",
              }}
            >
              {/* Corner decorations */}
              <span className="book-corner book-corner-tl" style={{ borderColor: "rgba(26,15,2,0.15)" }} aria-hidden="true" />
              <span className="book-corner book-corner-br" style={{ borderColor: "rgba(26,15,2,0.15)" }} aria-hidden="true" />

              <div
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.92rem",
                  color: "var(--color-charcoal)",
                  lineHeight: 1.85,
                  columnCount: 1,
                }}
              >
                <p className="mb-4">
                  I make software for people who think before they act. My work
                  sits at the overlap of product strategy, interaction design,
                  and engineering — which means I can take an idea from a rough
                  sketch to a shipped app without losing the thread.
                </p>
                <p className="mb-4">
                  Before going independent, I led product at two early-stage
                  companies and shipped three apps that collectively reached
                  50,000 users. I work alone or in very small teams, which
                  keeps the thinking clean.
                </p>
                <p>
                  I&apos;m drawn to problems where the solution is quieter than
                  expected. Where the right move is to take something away, not
                  add to it.
                </p>
              </div>
            </div>

            {/* Principles as a storybook list */}
            <div className="about-reveal">
              <div className="flex items-center gap-4 mb-5">
                <div style={{ height: "1px", flex: 1, background: "var(--color-rule)", opacity: 0.5 }} />
                <span
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: "0.6rem",
                    color: "var(--color-ash)",
                    letterSpacing: "0.22em",
                    textTransform: "uppercase",
                    whiteSpace: "nowrap",
                  }}
                >
                  Principles
                </span>
                <div style={{ height: "1px", flex: 1, background: "var(--color-rule)", opacity: 0.5 }} />
              </div>

              <ol className="space-y-4">
                {PRINCIPLES.map((principle, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-4 about-reveal"
                  >
                    <span
                      style={{
                        fontFamily: "var(--font-display)",
                        fontSize: "1.6rem",
                        color: "var(--color-pumpkin)",
                        opacity: 0.45,
                        lineHeight: 1,
                        flexShrink: 0,
                        marginTop: "0.1rem",
                        fontStyle: "italic",
                      }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <p
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: "0.88rem",
                        color: "var(--color-charcoal)",
                        lineHeight: 1.75,
                      }}
                    >
                      {principle}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>

    </section>
  );
}
