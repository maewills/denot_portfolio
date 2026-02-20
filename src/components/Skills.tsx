"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

const SKILLS = [
  { label: "Product Thinking",       description: "Problem framing, roadmaps, tradeoffs",         glyph: "✦" },
  { label: "UX Design",              description: "Flows, prototypes, research synthesis",         glyph: "✧" },
  { label: "iOS Development",        description: "Swift, SwiftUI, Apple frameworks",              glyph: "✦" },
  { label: "TypeScript",             description: "End-to-end type safety, DX-first",             glyph: "✧" },
  { label: "React / Next.js",        description: "Web apps, SSR, performance",                   glyph: "✦" },
  { label: "Design Systems",         description: "Tokens, components, documentation",             glyph: "✧" },
  { label: "AI-Enabled Workflows",   description: "LLM integration, prompt design",               glyph: "✦" },
  { label: "API Design",             description: "REST, GraphQL, Supabase, CloudKit",            glyph: "✧" },
  { label: "Accessibility",          description: "WCAG 2.1 AA, semantic HTML, ARIA",             glyph: "✦" },
];

export function Skills() {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef  = useRef<HTMLDivElement>(null);
  const gridRef    = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const ctx = gsap.context(() => {
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      // Header reveal
      if (headerRef.current?.children) {
        gsap.from(Array.from(headerRef.current.children), {
          opacity: 0,
          y: 30,
          stagger: 0.1,
          duration: 0.85,
          ease: "power3.out",
          scrollTrigger: {
            trigger: headerRef.current,
            start: "top 82%",
            once: true,
          },
        });
      }

      // Grid cells — wave pattern
      const cells = gridRef.current?.querySelectorAll(".skill-cell");
      if (cells) {
        gsap.from(Array.from(cells), {
          opacity: 0,
          y: 30,
          scale: 0.96,
          stagger: {
            amount: 0.55,
            from: "start",
            ease: "power1.inOut",
          },
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: {
            trigger: gridRef.current,
            start: "top 84%",
            once: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="skills"
      className="py-28 lg:py-36 band-dark"
      style={{ borderTop: "1px solid var(--color-rule)" }}
    >
      <div className="max-w-6xl mx-auto px-6 lg:px-16">
        <div ref={headerRef} className="mb-16 lg:mb-20">
          <div className="section-label mb-8">Capabilities</div>
          <h2
            className="font-display leading-none"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2.8rem, 6vw, 4.8rem)",
              color: "var(--color-ink)",
              letterSpacing: "-0.025em",
            }}
          >
            The instruments.
          </h2>
        </div>

        {/* Skills grid — 1px gap creates hairline border effect */}
        <div
          ref={gridRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px"
          style={{ backgroundColor: "var(--color-rule)" }}
        >
          {SKILLS.map((skill) => (
            <div
              key={skill.label}
              className="skill-cell px-8 py-8 group transition-colors duration-300"
              style={{ backgroundColor: "var(--color-paper)" }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.backgroundColor = "var(--color-paper-dark)";
                gsap.to(el.querySelector(".skill-glyph"), {
                  color: "var(--color-pumpkin)",
                  rotate: 45,
                  duration: 0.3,
                  ease: "power2.out",
                });
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.backgroundColor = "var(--color-paper)";
                gsap.to(el.querySelector(".skill-glyph"), {
                  color: "var(--color-mist)",
                  rotate: 0,
                  duration: 0.35,
                  ease: "power2.out",
                });
              }}
            >
              <div className="flex items-start gap-4">
                {/* Vintage glyph marker */}
                <span
                  className="skill-glyph mt-1 shrink-0 text-sm"
                  style={{ color: "var(--color-mist)", display: "inline-block" }}
                  aria-hidden="true"
                >
                  {skill.glyph}
                </span>
                <div>
                  <p
                    className="font-medium mb-2"
                    style={{
                      color: "var(--color-ink)",
                      fontFamily: "var(--font-sans)",
                      fontSize: "0.95rem",
                    }}
                  >
                    {skill.label}
                  </p>
                  <p
                    className="text-xs leading-relaxed"
                    style={{
                      color: "var(--color-ash)",
                      fontFamily: "var(--font-sans)",
                      lineHeight: "1.7",
                    }}
                  >
                    {skill.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
