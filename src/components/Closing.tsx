"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function Closing() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const ctasRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(contentRef.current, {
        opacity: 0,
        y: 60,
        duration: 1.4,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
          once: true,
        },
      });

      gsap.from(brandRef.current, {
        opacity: 0,
        scale: 0.95,
        duration: 1.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: brandRef.current,
          start: "top 80%",
          once: true,
        },
      });

      gsap.from(ctasRef.current, {
        opacity: 0,
        y: 30,
        duration: 1.0,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ctasRef.current,
          start: "top 85%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="closing"
      className="section-spacious"
      style={{ backgroundColor: "var(--color-paper)" }}
    >
      <div className="container container-tight content-left">
        <div ref={contentRef} className="space-y-20">
          {/* Main statement */}
          <div className="space-y-8">
            <p className="text-display text-3xl lg:text-5xl leading-tight max-w-[90%]">
              We are not here to scale noise.
            </p>

            <div className="content-block">
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                We build brands, products, and digital spaces that feel made — and mean something to the people who enter them.
              </p>
            </div>
          </div>

          {/* Brand statement */}
          <div ref={brandRef} className="vintage-card p-16 lg:p-20 text-center relative overflow-hidden">
            {/* Decorative corner elements */}
            <div className="book-corner-tl" />
            <div className="book-corner-tr" />
            <div className="book-corner-bl" />
            <div className="book-corner-br" />
            
            <div className="relative z-10 space-y-8">
              <h2 className="text-display text-4xl lg:text-6xl" style={{ 
                color: "var(--color-ink)",
                letterSpacing: "-0.03em" 
              }}>
                Denot
              </h2>
              <div className="divider-tarot max-w-md mx-auto">
                <span className="text-caption" style={{ color: "var(--color-ash)" }}>✦</span>
              </div>
              <p className="text-display text-2xl lg:text-3xl" style={{ 
                color: "var(--color-pumpkin)",
                lineHeight: 1.2 
              }}>
                Making. Marking. Meaning.
              </p>
            </div>
          </div>

          {/* Call to action */}
          <div ref={ctasRef} className="flex flex-wrap gap-8 justify-center lg:justify-start">
            <a
              href="#contact"
              className="btn btn-primary btn-large"
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: "rgba(242,228,196,0.55)" }}
              />
              Start a Project
            </a>
            <a
              href="#work"
              className="btn btn-secondary btn-large btn-arrow"
            >
              View Work
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
