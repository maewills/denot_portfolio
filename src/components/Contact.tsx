"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { Pumpkin } from "./illustrations/Pumpkin";

export function Contact() {
  const sectionRef  = useRef<HTMLElement>(null);
  const headerRef   = useRef<HTMLDivElement>(null);
  const availRef    = useRef<HTMLDivElement>(null);
  const emailRef    = useRef<HTMLDivElement>(null);
  const linksRef    = useRef<HTMLDivElement>(null);
  const pumpkinRef  = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const ctx = gsap.context(() => {
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      const elements = [headerRef.current, availRef.current, emailRef.current, linksRef.current];
      gsap.from(elements, {
        opacity: 0,
        y: 30,
        stagger: 0.14,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          once: true,
        },
      });

      // Pumpkin float in
      gsap.from(pumpkinRef.current, {
        opacity: 0,
        scale: 0.8,
        rotate: -10,
        duration: 1.4,
        ease: "power3.out",
        scrollTrigger: {
          trigger: pumpkinRef.current,
          start: "top 84%",
          once: true,
        },
      });

      // Pumpkin parallax
      gsap.to(pumpkinRef.current, {
        y: -40,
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
      className="py-28 lg:py-44"
      style={{ borderTop: "1px solid var(--color-rule)" }}
    >
      <div className="max-w-6xl mx-auto px-6 lg:px-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">

          {/* Content */}
          <div className="lg:col-span-7">
            {/* Header */}
            <div ref={headerRef} className="mb-12">
              <div className="section-label mb-8">Contact</div>
              <h2
                className="font-display leading-none mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "clamp(2.8rem, 6vw, 4.8rem)",
                  color: "var(--color-ink)",
                  letterSpacing: "-0.025em",
                }}
              >
                Let&apos;s make
                <br />
                <em style={{ fontStyle: "italic", color: "var(--color-pumpkin)", fontWeight: 300 }}>
                  something still.
                </em>
              </h2>
              <p
                className="text-base leading-relaxed max-w-md"
                style={{ color: "var(--color-charcoal)", fontFamily: "var(--font-sans)", lineHeight: "1.8" }}
              >
                I take on a small number of focused projects each year. If
                you&apos;re working on something that demands care, I&apos;d
                like to hear about it.
              </p>
            </div>

            {/* Availability box */}
            <div
              ref={availRef}
              className="flex items-center gap-3 mb-10 p-5 border"
              style={{ borderColor: "var(--color-pumpkin)", backgroundColor: "rgba(196,82,10,0.04)" }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0 illus-flicker"
                style={{ backgroundColor: "var(--color-pumpkin)" }}
              />
              <div>
                <p className="text-sm font-medium" style={{ color: "var(--color-ink)", fontFamily: "var(--font-sans)" }}>
                  Available for new projects
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--color-ash)", fontFamily: "var(--font-sans)" }}>
                  Taking limited engagements from Q3 2026 onward
                </p>
              </div>
            </div>

            {/* Email CTA */}
            <div ref={emailRef} className="mb-12">
              <a
                href="mailto:hello@eliasvann.com"
                className="inline-flex items-center gap-3 px-8 py-4 text-sm font-medium border-2 transition-all duration-300"
                style={{
                  backgroundColor: "var(--color-ink)",
                  borderColor: "var(--color-ink)",
                  color: "var(--color-paper)",
                  fontFamily: "var(--font-sans)",
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.backgroundColor = "var(--color-pumpkin)";
                  el.style.borderColor = "var(--color-pumpkin)";
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.backgroundColor = "var(--color-ink)";
                  el.style.borderColor = "var(--color-ink)";
                }}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "rgba(242,228,196,0.5)" }} />
                hello@eliasvann.com
              </a>
            </div>

            {/* Social links */}
            <div ref={linksRef} className="flex gap-8">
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
                  className="text-sm font-medium hover-underline transition-colors duration-200"
                  style={{ color: "var(--color-ash)", fontFamily: "var(--font-sans)" }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--color-pumpkin)")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = "var(--color-ash)")}
                >
                  {link.label} ↗
                </a>
              ))}
            </div>
          </div>

          {/* Pumpkin illustration */}
          <div
            className="lg:col-span-5 flex items-center justify-center lg:justify-end pt-8 lg:pt-0"
            aria-hidden="true"
          >
            <div ref={pumpkinRef} className="illus-float">
              <Pumpkin
                className="w-44 h-48 lg:w-64 lg:h-72"
                style={{ color: "var(--color-charcoal)", opacity: 0.22 } as React.CSSProperties}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
