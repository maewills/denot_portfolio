"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { WalkingSprite } from "./WalkingSprite";

const SKILLS = [
  { roman: "I",    label: "Product Thinking",     description: "Problem framing, roadmaps, tradeoffs",      glyph: "⚙" },
  { roman: "II",   label: "UX Design",             description: "Flows, prototypes, research synthesis",     glyph: "✦" },
  { roman: "III",  label: "iOS Development",       description: "Swift, SwiftUI, Apple frameworks",          glyph: "⌘" },
  { roman: "IV",   label: "TypeScript",            description: "End-to-end type safety, DX-first",         glyph: "❡" },
  { roman: "V",    label: "React / Next.js",       description: "Web apps, SSR, performance",               glyph: "❧" },
  { roman: "VI",   label: "Design Systems",        description: "Tokens, components, documentation",         glyph: "◈" },
  { roman: "VII",  label: "AI-Enabled Workflows",  description: "LLM integration, prompt design",           glyph: "◉" },
  { roman: "VIII", label: "API Design",            description: "REST, GraphQL, Supabase, CloudKit",        glyph: "⟡" },
  { roman: "IX",   label: "Accessibility",         description: "WCAG 2.1 AA, semantic HTML, ARIA",         glyph: "⬡" },
];

const DOGGO_FRAMES = [
  "/doggo%201.png",
  "/doggo%202.png",
  "/doggo%203.png",
  "/doggo%204.png",
  "/doggo%205.png",
];

export function Skills() {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef    = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(".skills-chapter", {
        opacity: 0, y: 24, duration: 0.85, ease: "power3.out",
        scrollTrigger: { trigger: ".skills-chapter", start: "top 86%", once: true },
      });
      gsap.from(".skills-headline", {
        opacity: 0, y: 36, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: ".skills-headline", start: "top 88%", once: true },
      });
      gsap.from(".skills-ornament", {
        scaleX: 0, transformOrigin: "left center", duration: 1.2, ease: "power3.out",
        scrollTrigger: { trigger: ".skills-ornament", start: "top 88%", once: true },
      });
      const entries = gridRef.current?.querySelectorAll(".skill-entry");
      if (entries) {
        gsap.from(Array.from(entries), {
          opacity: 0, y: 18, stagger: 0.07, duration: 0.6, ease: "power3.out",
          scrollTrigger: { trigger: gridRef.current, start: "top 82%", once: true },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="skills"
      className="w-full relative overflow-hidden"
      style={{
        background: "linear-gradient(180deg, #f2e4c4 0%, #e8d0a0 50%, #f0dab2 100%)",
        borderTop: "4px double var(--color-ink)",
        borderBottom: "4px double var(--color-ink)",
        paddingTop: "6rem",
        paddingBottom: "9rem",
      }}
    >
      {/* Manuscript watermark */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 31px, rgba(26,15,2,0.04) 32px)",
          backgroundSize: "100% 32px",
        }}
      />

      <div className="relative max-w-6xl mx-auto px-6 lg:px-16">

        {/* Chapter header */}
        <div className="text-center mb-14">
          <p
            className="skills-chapter tracking-widest uppercase mb-4"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "0.62rem",
              color: "var(--color-pumpkin)",
              letterSpacing: "0.26em",
            }}
          >
            ✦ Chapter II ✦
          </p>

          <h2
            className="skills-headline"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(3rem, 8vw, 5.5rem)",
              color: "var(--color-ink)",
              lineHeight: 1,
              letterSpacing: "-0.02em",
            }}
          >
            The Instruments.
          </h2>

          {/* Ornamental rule */}
          <div className="flex items-center justify-center gap-4 mt-6">
            <div
              className="skills-ornament"
              style={{ height: "1px", width: "80px", background: "var(--color-rule)", opacity: 0.7 }}
            />
            <span style={{ color: "var(--color-pumpkin)", fontSize: "0.9rem", opacity: 0.7 }}>❧</span>
            <div
              className="skills-ornament"
              style={{ height: "1px", width: "80px", background: "var(--color-rule)", opacity: 0.7 }}
            />
          </div>

          <p
            className="mt-5 max-w-lg mx-auto"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "0.88rem",
              color: "var(--color-ash)",
              lineHeight: 1.8,
              fontStyle: "italic",
            }}
          >
            A craftsman&apos;s tools, recorded here in the manner of a working grimoire.
          </p>
        </div>

        {/* Illuminated grid */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          style={{
            border: "1px solid rgba(26,15,2,0.12)",
            boxShadow: "0 4px 30px rgba(26,15,2,0.08), inset 0 0 0 6px rgba(26,15,2,0.03)",
          }}
        >
          {SKILLS.map((skill, i) => {
            const isLastRow = i >= SKILLS.length - (SKILLS.length % 3 || 3);
            const isLastInRow = (i + 1) % 3 === 0;
            return (
              <div
                key={skill.label}
                className="skill-entry group relative"
                style={{
                  padding: "2rem 2rem",
                  borderRight: !isLastInRow ? "1px solid rgba(26,15,2,0.08)" : "none",
                  borderBottom: !isLastRow ? "1px solid rgba(26,15,2,0.08)" : "none",
                  backgroundColor: "transparent",
                  cursor: "default",
                  transition: "background 0.3s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "rgba(196,82,10,0.04)";
                  const roman = e.currentTarget.querySelector<HTMLElement>(".skill-roman");
                  if (roman) roman.style.color = "var(--color-pumpkin)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                  const roman = e.currentTarget.querySelector<HTMLElement>(".skill-roman");
                  if (roman) roman.style.color = "rgba(26,15,2,0.15)";
                }}
              >
                {/* Roman numeral watermark */}
                <span
                  className="skill-roman absolute top-3 right-3 font-display italic transition-colors duration-300"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "2.8rem",
                    lineHeight: 1,
                    color: "rgba(26,15,2,0.1)",
                    pointerEvents: "none",
                    userSelect: "none",
                  }}
                >
                  {skill.roman}
                </span>

                {/* Glyph */}
                <div
                  className="mb-3 text-xl"
                  style={{ color: "var(--color-rule)", lineHeight: 1 }}
                  aria-hidden="true"
                >
                  {skill.glyph}
                </div>

                {/* Label */}
                <p
                  className="mb-1.5"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "1.25rem",
                    color: "var(--color-ink)",
                    lineHeight: 1.2,
                  }}
                >
                  {skill.label}
                </p>

                {/* Description */}
                <p
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: "0.78rem",
                    color: "var(--color-ash)",
                    lineHeight: 1.7,
                  }}
                >
                  {skill.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Bottom ornament */}
        <p
          className="text-center mt-10"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1.3rem",
            color: "var(--color-rule)",
            letterSpacing: "0.15em",
            opacity: 0.5,
          }}
          aria-hidden="true"
        >
          ❧ — ❧
        </p>
      </div>

      {/* Walking doggo */}
      <WalkingSprite
        frames={DOGGO_FRAMES}
        bottom="0px"
        direction="ltr"
        duration={22}
        delay={1.5}
        width={110}
        height={90}
        scale={1}
      />
    </section>
  );
}
