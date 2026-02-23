"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function Intro() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Simple fade-in animation
      const elements = contentRef.current?.querySelectorAll(".intro-element");
      if (elements) {
        gsap.from(elements, {
          opacity: 0,
          y: 30,
          duration: 1,
          stagger: 0.2,
          ease: "power2.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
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
      className="section min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ backgroundColor: "var(--color-paper)" }}
    >
      {/* Subtle background */}
      <div className="absolute inset-0 opacity-5">
        <div className="h-full w-full" style={{
          backgroundImage: `
            radial-gradient(circle at 30% 40%, var(--color-pumpkin) 0%, transparent 50%),
            radial-gradient(circle at 70% 60%, var(--color-purple) 0%, transparent 50%)
          `
        }} />
      </div>

      {/* Main content */}
      <div ref={contentRef} className="container relative z-10 container-tight content-left">
        <div className="space-y-12">
          {/* Section label */}
          <div className="section-label intro-element">
            Intro
          </div>

          {/* Main statement */}
          <div className="intro-element space-y-8">
            <div className="max-w-[90%]">
              <p className="text-display text-4xl lg:text-6xl leading-tight" style={{ 
                color: "var(--color-ink)",
                fontWeight: 300 
              }}>
                Digital spaces don't have to feel disposable.
              </p>
            </div>

            <div className="content-block intro-element">
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                At Denot, we create apps and websites that feel <span className="text-pumpkin" style={{ fontWeight: 500 }}>authored</span> — not assembled. 
                Structured with intention. Designed with atmosphere. Built with technical precision.
              </p>
            </div>

            <div className="intro-element space-y-6">
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                We work where craft meets code.
              </p>
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                Where clarity leads decisions.
              </p>
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                Where meaning is part of the product — not an afterthought.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
