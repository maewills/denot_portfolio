"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Cat } from "./illustrations/Cat";

const PRINCIPLES = [
  "Calm is a feature, not an absence of ambition.",
  "Restraint requires more courage than abundance.",
  "Every pixel is a decision — make it deliberately.",
  "Ship with intention, never with urgency.",
  "Good design disappears. Great design is never noticed.",
];

export function About() {
  const sectionRef    = useRef<HTMLElement>(null);
  const headerRef     = useRef<HTMLDivElement>(null);
  const bioRef        = useRef<HTMLDivElement>(null);
  const principlesRef = useRef<HTMLUListElement>(null);
  const catRef        = useRef<HTMLDivElement>(null);
  const statsRef      = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const ctx = gsap.context(() => {
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      // Section header
      if (headerRef.current?.children) {
        gsap.from(Array.from(headerRef.current.children), {
          opacity: 0, y: 30, stagger: 0.1, duration: 0.85, ease: "power3.out",
          scrollTrigger: { trigger: headerRef.current, start: "top 82%", once: true },
        });
      }

      // Bio paragraphs
      const bios = bioRef.current?.querySelectorAll("p");
      if (bios) {
        gsap.from(Array.from(bios), {
          opacity: 0, y: 24, stagger: 0.15, duration: 0.85, ease: "power3.out",
          scrollTrigger: { trigger: bioRef.current, start: "top 82%", once: true },
        });
      }

      // Principles — slide in from left
      const items = principlesRef.current?.querySelectorAll("li");
      if (items) {
        gsap.from(Array.from(items), {
          opacity: 0, x: -24, stagger: 0.1, duration: 0.7, ease: "power3.out",
          scrollTrigger: { trigger: principlesRef.current, start: "top 84%", once: true },
        });
      }

      // Cat illustration — parallax float in
      gsap.from(catRef.current, {
        opacity: 0, scale: 0.85, y: 30, duration: 1.4, ease: "power3.out",
        scrollTrigger: { trigger: catRef.current, start: "top 80%", once: true },
      });

      // Stats — fade up
      const statRows = statsRef.current?.querySelectorAll("div");
      if (statRows) {
        gsap.from(Array.from(statRows), {
          opacity: 0, y: 16, stagger: 0.1, duration: 0.7, ease: "power3.out",
          scrollTrigger: { trigger: statsRef.current, start: "top 84%", once: true },
        });
      }

      // Cat subtle scroll parallax
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          gsap.set(catRef.current, { y: self.progress * -30 });
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="py-28 lg:py-36"
      style={{ borderTop: "1px solid var(--color-rule)" }}
    >
      <div className="max-w-6xl mx-auto px-6 lg:px-16">
        {/* Header */}
        <div ref={headerRef} className="mb-16 lg:mb-20">
          <div className="section-label mb-8">The Maker</div>
          <h2
            className="font-display leading-none"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2.8rem, 6vw, 4.8rem)",
              color: "var(--color-ink)",
              letterSpacing: "-0.025em",
            }}
          >
            A brief account.
          </h2>
        </div>

        {/* Two-column */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
          {/* Bio + principles */}
          <div className="lg:col-span-7">
            <div
              ref={bioRef}
              className="space-y-5 text-base leading-relaxed mb-14"
              style={{ color: "var(--color-charcoal)", fontFamily: "var(--font-sans)", lineHeight: "1.85" }}
            >
              <p>
                I make software for people who think before they act. My work
                sits at the overlap of product strategy, interaction design,
                and engineering — which means I can take an idea from a rough
                sketch to a shipped app without losing the thread.
              </p>
              <p>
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

            {/* Divider */}
            <div className="divider-tarot mb-10">
              <span
                className="text-xs tracking-widest uppercase"
                style={{ letterSpacing: "0.14em", whiteSpace: "nowrap" }}
              >
                Principles
              </span>
            </div>

            <ul ref={principlesRef} className="space-y-5">
              {PRINCIPLES.map((principle, i) => (
                <li key={i} className="flex items-start gap-4">
                  <span
                    className="font-display italic text-lg leading-none mt-1 shrink-0"
                    style={{ fontFamily: "var(--font-display)", color: "var(--color-pumpkin)", opacity: 0.5 }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "var(--color-charcoal)", fontFamily: "var(--font-sans)", lineHeight: "1.75" }}
                  >
                    {principle}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* Cat + stats */}
          <div className="lg:col-span-5 flex flex-col items-start lg:items-center gap-10">
            <div ref={catRef} className="relative" aria-hidden="true">
              <Cat
                className="w-44 h-52 lg:w-60 lg:h-72"
                style={{ color: "var(--color-charcoal)", opacity: 0.22 } as React.CSSProperties}
              />
              {/* Moon glow behind cat */}
              <div
                className="absolute inset-0 -z-10"
                style={{
                  background: "radial-gradient(circle at 50% 40%, rgba(212,184,96,0.08) 0%, transparent 70%)",
                }}
              />
            </div>

            {/* Stats */}
            <div
              ref={statsRef}
              className="w-full border-t pt-8 space-y-6"
              style={{ borderColor: "var(--color-rule)" }}
            >
              {[
                { label: "Based in",       value: "Portland, OR" },
                { label: "Working since",  value: "2017" },
                { label: "Apps shipped",   value: "12" },
                { label: "Preferred stack",value: "Swift + Next.js" },
              ].map((fact) => (
                <div key={fact.label} className="flex justify-between items-baseline">
                  <span className="text-xs font-medium" style={{ color: "var(--color-ash)", fontFamily: "var(--font-sans)" }}>
                    {fact.label}
                  </span>
                  <span className="text-sm font-medium" style={{ color: "var(--color-charcoal)", fontFamily: "var(--font-sans)" }}>
                    {fact.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
