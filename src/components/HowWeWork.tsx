"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function HowWeWork() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(contentRef.current, {
        opacity: 0,
        y: 40,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          once: true,
        },
      });

      const listItems = listRef.current?.querySelectorAll("li");
      if (listItems) {
        gsap.from(Array.from(listItems), {
          opacity: 0,
          x: -20,
          stagger: 0.1,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: listRef.current,
            start: "top 85%",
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
      id="how-we-work"
      className="section"
      style={{ 
        backgroundColor: "var(--color-paper)",
        borderTop: "1px solid var(--color-rule)",
        borderBottom: "1px solid var(--color-rule)",
      }}
    >
      <div className="container container-tight content-left">
        <div ref={contentRef}>
          {/* Section label */}
          <div className="section-label mb-12">
            How We Work
          </div>

          {/* Main content */}
          <div className="space-y-8">
            <div className="space-y-6">
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                We don't rush decisions.
              </p>
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                We do move projects forward.
              </p>
            </div>

            <p className="text-body text-lg lg:text-xl leading-relaxed">
              Denot balances thoughtful product design with structured delivery.
            </p>

            <p className="text-body text-lg lg:text-xl leading-relaxed">
              That means:
            </p>

            <div ref={listRef} className="space-y-4 ml-8 mt-8">
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Clear project scoping</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Defined build phases</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Transparent timelines</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Focused iteration</p>
              </div>
            </div>

            <div className="mt-12 vintage-card p-8 lg:p-12">
              <div className="space-y-4">
                <p className="text-display text-2xl lg:text-3xl" style={{ color: "var(--color-pumpkin)" }}>
                  Crafted with care.
                </p>
                <p className="text-display text-2xl lg:text-3xl" style={{ color: "var(--color-pumpkin)" }}>
                  Delivered with clarity.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
