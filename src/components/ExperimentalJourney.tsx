"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function ExperimentalJourney() {
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Simple, elegant fade-in animation
      const textElements = containerRef.current?.querySelectorAll(".journey-text");
      if (textElements) {
        gsap.from(textElements, {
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
            linear-gradient(var(--color-rule) 1px, transparent 1px),
            linear-gradient(90deg, var(--color-rule) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px'
        }} />
      </div>

      {/* Main content */}
      <div ref={containerRef} className="container relative z-10 text-center">
        <div className="max-w-4xl mx-auto space-y-8">
          {[
            "Code",
            "Becomes",
            "Art",
            "Through",
            "Motion"
          ].map((word, i) => (
            <h1
              key={i}
              className="journey-text text-display text-6xl lg:text-8xl font-light"
              style={{
                color: `var(--color-${['ink', 'pumpkin', 'purple', 'moon', 'charcoal'][i]})`,
              }}
            >
              {word}
            </h1>
          ))}
        </div>

        {/* Simple subtitle */}
        <div className="mt-16">
          <p className="text-body text-xl lg:text-2xl max-w-2xl mx-auto">
            Where <span className="text-pumpkin font-medium">engineering</span> meets{" "}
            <span className="text-purple font-medium">imagination</span>
          </p>
        </div>
      </div>
    </section>
  );
}
